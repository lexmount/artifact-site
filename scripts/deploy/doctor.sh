#!/usr/bin/env bash
# Pre-flight for `make up`: catches the configuration mistakes that would otherwise surface as a
# container that starts fine and fails on the first upload. Same rules as src/lib/runtime.ts,
# checked before a container exists. Exit 1 on any error; warnings do not block.
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

errors=0
warnings=0
err()  { fail "$*"; errors=$((errors + 1)); }
wrn()  { warn "$*"; warnings=$((warnings + 1)); }

# ---- tooling ------------------------------------------------------------------------------
if ! command -v docker >/dev/null 2>&1; then
  err "docker is not on PATH."
elif ! docker info >/dev/null 2>&1; then
  err "Cannot reach the docker daemon (the current user lacks permission, or the service is not running)."
else
  ok "docker $(docker version --format '{{.Server.Version}}' 2>/dev/null)"
fi
if docker compose version >/dev/null 2>&1; then
  cv="$(docker compose version --short 2>/dev/null)"
  # env_file.required (used by docker-compose.yml) needs compose 2.24+.
  major="${cv%%.*}"; rest="${cv#*.}"; minor="${rest%%.*}"
  if [ "${major:-0}" -lt 2 ] || { [ "${major:-0}" -eq 2 ] && [ "${minor:-0}" -lt 24 ]; }; then
    err "docker compose $cv is too old; 2.24 or newer is required (for the env_file.required syntax)."
  else
    ok "docker compose $cv"
  fi
else
  err "docker compose (the v2 plugin) is not available."
fi

# ---- .env ----------------------------------------------------------------------------------
if [ ! -f "$ENV_FILE" ]; then
  err ".env does not exist: cp .env.example .env, then fill it in following the comments."
  echo; fail "$errors error(s)."; exit 1
fi
if grep -q $'\r' "$ENV_FILE"; then err ".env has CRLF line endings (Windows format); compose will treat the \\r as part of the value."; fi
# Same shape compose accepts: optional leading whitespace, KEY=…, or a comment / blank line.
bad_lines="$(grep -nvE '^[[:space:]]*(#|$)|^[[:space:]]*[A-Za-z_][A-Za-z0-9_]*=' "$ENV_FILE" || true)"
if [ -n "$bad_lines" ]; then err ".env has lines that are not in KEY=VALUE form (no export, no spaces around the equals sign):"$'\n'"$bad_lines"; fi
# `KEY= # note` is not an empty value to compose: the app receives the literal `# note`.
hash_lines="$(grep -nE '^[[:space:]]*[A-Za-z_][A-Za-z0-9_]*=[[:space:]]*#' "$ENV_FILE" || true)"
if [ -n "$hash_lines" ]; then err ".env has lines like \"KEY= # comment\": compose passes \"# ...\" to the app as the value. For an empty value write just KEY= and put the comment on its own line:"$'\n'"$hash_lines"; fi
dollar_lines="$(grep -nE '^[[:space:]]*[A-Za-z_][A-Za-z0-9_]*=.*\$' "$ENV_FILE" | grep -v '\$\$' || true)"
if [ -n "$dollar_lines" ]; then wrn ".env has values containing \$: compose treats it as variable interpolation. Write a literal \$ as \$\$."$'\n'"$dollar_lines"; fi
load_env

# ---- required ------------------------------------------------------------------------------
url="${ARTIFACT_PUBLIC_URL:-}"
if [ -z "$url" ]; then
  wrn "ARTIFACT_PUBLIC_URL is not set. It is required behind a reverse proxy; otherwise the OIDC callback, CSRF checks and the addresses in /for-agents.md are guessed from the request Host."
elif ! [[ "$url" =~ ^https?://[^/[:space:]?#@]+(/[a-zA-Z0-9_-]+)*$ ]]; then
  err "ARTIFACT_PUBLIC_URL=$url has the wrong format: expected http(s)://host[:port], with an optional path and no trailing slash."
elif [[ "$url" =~ ^https?://([^/:]+\.)?example\.(net|com|org)(:[0-9]+)?$ ]]; then
  err "ARTIFACT_PUBLIC_URL=$url is still the template placeholder. Set it to this site's real address; otherwise writes are rejected by the Origin check, the OIDC callback points at example.net, and agents get a bogus API address."
else
  ok "public url $url"
fi

case "${ARTIFACT_MCP_APPS:-off}" in
  on) if [ -z "$url" ]; then err "ARTIFACT_MCP_APPS=on requires ARTIFACT_PUBLIC_URL for preview frames."; fi ;;
  off) ;;
  *) err "ARTIFACT_MCP_APPS must be on or off." ;;
esac

# Next embeds the mount at build time; changing only the runtime URL cannot move it.
mount="${ARTIFACT_BASE_PATH:-}"
if ! [[ "$mount" =~ ^(/[a-zA-Z0-9_-]+)*$ ]]; then err "ARTIFACT_BASE_PATH must be empty or a path such as /artifact-site, with no trailing slash."; fi
mount_root="${mount#/}"; mount_root="${mount_root%%/*}"
# Read the same list used by next.config.ts and the boot check; no host Node/jq dependency.
while IFS= read -r reserved; do
  if [ "$mount_root" = "$reserved" ]; then err "ARTIFACT_BASE_PATH starts with a reserved application route: /$reserved. Use a distinct prefix such as /artifact-site."; fi
done < <(sed -n 's/^[[:space:]]*"\([^"]*\)".*/\1/p' "$ROOT/config/reserved-base-paths.json")
url_path="${url#*://}"; url_path="${url_path#${url_path%%/*}}"
if [ "$url_path" != "$mount" ]; then err "ARTIFACT_PUBLIC_URL path must match ARTIFACT_BASE_PATH. Build a matching image before starting."; fi
if [ -n "$mount" ]; then
  [ -n "$url" ] || err "Subpath deployments require ARTIFACT_PUBLIC_URL."
  wrn "Subpath mode: the image must be built for $mount. Preserve that prefix at the gateway and rewrite exact OAuth discovery routes; see SELFHOST.md."
fi

# ---- metadata ------------------------------------------------------------------------------
case "${ARTIFACT_DB_DRIVER:-}" in
  ''|postgres) ;;
  sqlite) err "ARTIFACT_DB_DRIVER=sqlite is for the test runner only; production deployments must use Postgres: remove this variable." ;;
  *) err "ARTIFACT_DB_DRIVER=${ARTIFACT_DB_DRIVER} is not recognised; the only valid value is postgres (or leave it empty)." ;;
esac
if bundled_postgres; then
  if [ -z "${POSTGRES_PASSWORD:-}" ]; then
    # No default on purpose (a template default ends up on public IPs); generate one and write it
    # back so the minimal .env stays minimal. Replace an existing empty line rather than append —
    # compose would otherwise read whichever copy wins.
    gen="$(od -An -N16 -tx1 /dev/urandom | tr -d ' \n')"
    if grep -qE '^[[:space:]]*POSTGRES_PASSWORD=' "$ENV_FILE"; then
      sed -i.bak -E "s|^[[:space:]]*POSTGRES_PASSWORD=.*$|POSTGRES_PASSWORD=$gen|" "$ENV_FILE" && rm -f "$ENV_FILE.bak"
    else
      printf '\nPOSTGRES_PASSWORD=%s\n' "$gen" >> "$ENV_FILE"
    fi
    export POSTGRES_PASSWORD="$gen"
    ok "metadata: bundled Postgres ($(pg_image)). POSTGRES_PASSWORD was empty; generated one and wrote it back to .env (do not change it once set)."
  elif ! [[ "${POSTGRES_PASSWORD}" =~ ^[A-Za-z0-9_.-]+$ ]]; then
    err "POSTGRES_PASSWORD contains characters that are special in URLs and would break the connection string. Use only letters, digits, _ . -."
  else
    pdp="$(pg_data_path)"
    ok "metadata: bundled Postgres ($(pg_image)), data directory ${POSTGRES_DATA_PATH:-./pgdata}"
    if [ -d "$pdp" ] && [ -n "$(ls -A "$pdp" 2>/dev/null)" ]; then
      info "  The data directory is already initialised: the database password was fixed on first start, so changing POSTGRES_PASSWORD in .env later does not change it (to change it, run make psql → ALTER ROLE artifact_hub PASSWORD '…' first, then update .env)."
    fi
  fi
else
  if [[ "${ARTIFACT_DATABASE_URL}" =~ ^postgres(ql)?:// ]]; then
    ok "metadata: external Postgres $(redact_url "$ARTIFACT_DATABASE_URL")"
  else
    err "ARTIFACT_DATABASE_URL is not a postgres:// connection string."
  fi
fi

# Amazon RDS IAM authentication: the password is a short-lived token signed per connection, so the URL
# must carry none, must name the user, and must keep TLS on. The same rules the app enforces at boot
# (src/lib/db-iam.ts); repeated here so a mistake shows up before the container restarts.
case "${ARTIFACT_DATABASE_AUTH:-password}" in
  password) ;;
  rds-iam)
    if bundled_postgres; then
      err "ARTIFACT_DATABASE_AUTH=rds-iam needs an external Amazon RDS database: set ARTIFACT_DATABASE_URL."
    else
      iam_url="${ARTIFACT_DATABASE_URL}"
      iam_host="${iam_url#*@}"; iam_host="${iam_host%%[/:?]*}"
      iam_region=""
      if [[ "$iam_host" =~ \.([a-z]{2}(-[a-z]+){1,2}-[0-9]{1,2})\.rds\.amazonaws\.com(\.cn)?$ ]] || [[ "$iam_host" =~ \.rds\.([a-z]{2}(-[a-z]+){1,2}-[0-9]{1,2})\.amazonaws\.com\.cn$ ]]; then
        iam_region="${BASH_REMATCH[1]}"
      else
        iam_region="${AWS_REGION:-${AWS_DEFAULT_REGION:-}}"
      fi
      iam_bad=0
      iam_fail() { err "$1"; iam_bad=1; }
      # user[:password]@ — an empty password (postgres://user:@host) is none, as describeDatabaseAuth reads it.
      iam_userinfo="${iam_url#*://}"
      if [[ "$iam_userinfo" == *@* ]]; then iam_userinfo="${iam_userinfo%%@*}"; else iam_userinfo=""; fi
      iam_user="${iam_userinfo%%:*}"
      iam_password=""; if [[ "$iam_userinfo" == *:* ]]; then iam_password="${iam_userinfo#*:}"; fi
      if [ -n "$iam_password" ]; then iam_fail "ARTIFACT_DATABASE_URL must not contain a password with ARTIFACT_DATABASE_AUTH=rds-iam; the password is an IAM token."
      elif [ -z "$iam_user" ]; then iam_fail "ARTIFACT_DATABASE_URL must name the database user (postgres://user@host/db) with ARTIFACT_DATABASE_AUTH=rds-iam."; fi
      if [[ "$iam_url" =~ [?\&](host|port|user|password)= ]]; then iam_fail "ARTIFACT_DATABASE_URL must not set host, port, user or password as a query parameter with ARTIFACT_DATABASE_AUTH=rds-iam."; fi
      if [[ "$iam_url" =~ [?\&]uselibpqcompat= ]]; then iam_fail "ARTIFACT_DATABASE_URL must not set uselibpqcompat with ARTIFACT_DATABASE_AUTH=rds-iam; it turns off verification of the server certificate."; fi
      if ! [[ "$iam_url" =~ [?\&]sslmode=(require|verify-ca|verify-full)(\&|$) ]]; then iam_fail "ARTIFACT_DATABASE_URL must set sslmode=verify-full (or require / verify-ca) with ARTIFACT_DATABASE_AUTH=rds-iam; IAM tokens are never sent without TLS."; fi
      if [ -z "$iam_region" ]; then iam_fail "The database host does not name an AWS region, so set AWS_REGION (or AWS_DEFAULT_REGION) to the region of the RDS instance."; fi
      if [ "$iam_bad" = 0 ]; then ok "metadata: RDS IAM authentication, region ${iam_region} (the token is signed per connection; make backup / make psql cannot use it, take RDS snapshots instead)"; fi
    fi ;;
  *) err "ARTIFACT_DATABASE_AUTH=${ARTIFACT_DATABASE_AUTH} is not recognised; valid values are password / rds-iam (or leave it empty)." ;;
esac

# A pre-release SQLite deployment of this repo (the old docker-compose.yml named the container
# `aigc-artifact-platform`; named volume `<project>_artifact-data` holding sites.sqlite). This
# version has no sqlite→postgres migration and `make up --remove-orphans` will remove that
# container — say so before somebody concludes the upgrade lost their data.
legacy_ct="$(docker ps -a --format '{{.Names}}' 2>/dev/null | grep -x 'aigc-artifact-platform' || true)"
legacy_vol="$(docker volume ls --format '{{.Name}}' 2>/dev/null | grep -E '(^|_)artifact-data$' || true)"
if [ -n "$legacy_ct$legacy_vol" ]; then
  wrn "Leftovers of a legacy (SQLite) deployment detected: ${legacy_ct:+container $legacy_ct }${legacy_vol:+named volume $legacy_vol}. This version does not migrate SQLite data; make up removes the old container as an orphan and leaves the old volume in place, unmounted. Old sites will not appear in the new database. To keep the old data, docker cp sites.sqlite and sites/ out before upgrading."
fi

# ---- files ---------------------------------------------------------------------------------
case "${ARTIFACT_STORAGE_DRIVER:-}" in
  ''|local|s3) ;;
  *) err "ARTIFACT_STORAGE_DRIVER=${ARTIFACT_STORAGE_DRIVER} is not recognised; valid values are local / s3 (or leave it empty to infer from the S3 variables)." ;;
esac
if local_files; then
  dp="$(data_path)"
  ok "files: local disk $dp"
  if [ -n "${ARTIFACT_S3_BUCKET:-}" ]; then wrn "ARTIFACT_S3_BUCKET is configured but ARTIFACT_STORAGE_DRIVER=local is set explicitly; files will not go to the bucket."; fi
  if [ -e "$dp" ] && [ ! -d "$dp" ]; then err "$dp exists but is not a directory."; fi
  if [ -d "$dp" ] && [ ! -w "$dp" ]; then wrn "$dp is not writable by the current user; the container fixes ownership as root, which is usually fine."; fi
  if [ -d "$dp" ] && command -v stat >/dev/null 2>&1; then
    fstype="$(stat -f -c %T "$dp" 2>/dev/null || true)"
    case "$fstype" in nfs*|cifs|smb*) wrn "$dp is on $fstype. root_squash stops the container from fixing ownership, so startup will FATAL." ;; esac
  fi
else
  # The key pair is optional but never half set; without it the AWS SDK's default credential chain
  # applies (EKS Pod Identity, IRSA, an ECS task role, an instance profile). The endpoint is optional
  # for AWS S3 itself, in which case the region is required. Same rules as src/lib/s3-config.ts.
  s3_problems=""
  [ -n "${ARTIFACT_S3_BUCKET:-}" ] || s3_problems="$s3_problems ARTIFACT_S3_BUCKET is missing."
  if [ -n "${ARTIFACT_S3_ACCESS_KEY_ID:-}" ] && [ -z "${ARTIFACT_S3_SECRET_ACCESS_KEY:-}" ] || [ -z "${ARTIFACT_S3_ACCESS_KEY_ID:-}" ] && [ -n "${ARTIFACT_S3_SECRET_ACCESS_KEY:-}" ]; then
    s3_problems="$s3_problems ARTIFACT_S3_ACCESS_KEY_ID and ARTIFACT_S3_SECRET_ACCESS_KEY must be set together, or both left empty to use the AWS default credential chain."
  fi
  if [ -z "${ARTIFACT_S3_ENDPOINT:-}" ] && [ -z "${ARTIFACT_S3_REGION:-}" ]; then
    s3_problems="$s3_problems ARTIFACT_S3_REGION is required when ARTIFACT_S3_ENDPOINT is empty (AWS S3)."
  fi
  if [ -n "$s3_problems" ]; then
    err "File storage is set to S3, but:$s3_problems"
  elif [ -n "${ARTIFACT_S3_ACCESS_KEY_ID:-}" ]; then
    ok "files: S3 bucket ${ARTIFACT_S3_BUCKET} @ ${ARTIFACT_S3_ENDPOINT:-AWS S3} (access key pair)"
  else
    ok "files: S3 bucket ${ARTIFACT_S3_BUCKET} @ ${ARTIFACT_S3_ENDPOINT:-AWS S3} (AWS default credential chain: Pod Identity, IRSA, instance or task role; this check cannot verify it, the first upload does)"
    # Before the keys became optional, forgetting them stopped boot. Keep that safety net for the services
    # that have no AWS identity: off AWS the chain finds nothing and the first request fails after IMDS timeouts.
    if [ -n "${ARTIFACT_S3_ENDPOINT:-}" ]; then
      wrn "ARTIFACT_S3_ENDPOINT is set but both ARTIFACT_S3_ACCESS_KEY_ID and ARTIFACT_S3_SECRET_ACCESS_KEY are empty, so the AWS default credential chain will be used. That is right on AWS with an IAM identity (for example a VPC endpoint URL). For MinIO, COS, OSS or any other S3-compatible service, set both keys: without them the first upload or read fails."
    fi
  fi
fi

if [[ "${ARTIFACT_PACKAGE_UPLOAD_CONCURRENCY:-4}" =~ ^[0-9]+$ ]] && (( ${ARTIFACT_PACKAGE_UPLOAD_CONCURRENCY:-4} < 1 || ${ARTIFACT_PACKAGE_UPLOAD_CONCURRENCY:-4} > 16 )); then
  [ -z "${ARTIFACT_PACKAGE_UPLOAD_CONCURRENCY:-}" ] || err "ARTIFACT_PACKAGE_UPLOAD_CONCURRENCY must be between 1 and 16."
fi
if [ "${ARTIFACT_PACKAGE_JOB_TIMEOUT_MS:-}" = "0" ]; then err "ARTIFACT_PACKAGE_JOB_TIMEOUT_MS must be positive."; fi

# ---- numbers -------------------------------------------------------------------------------
for k in ARTIFACT_PACKAGE_UPLOAD_CONCURRENCY ARTIFACT_PACKAGE_JOB_TIMEOUT_MS ARTIFACT_ARCHIVE_MAX_BYTES ARTIFACT_MAX_BYTES ARTIFACT_MAX_FILES ARTIFACT_MAX_FILE_BYTES ARTIFACT_INLINE_UPLOAD_MAX_BYTES \
         ARTIFACT_RATE_LIMIT_BURST ARTIFACT_RATE_LIMIT_PER_MIN ARTIFACT_RATE_LIMIT_MAX_KEYS \
         ARTIFACT_S3_CACHE_BYTES ARTIFACT_CONVERT_TIMEOUT_MS ARTIFACT_CONVERT_CONCURRENCY ARTIFACT_DELETED_RETENTION_DAYS ARTIFACT_QUOTA_SITES_PER_USER ARTIFACT_QUOTA_BYTES_PER_USER \
         ARTIFACT_QUOTA_SITES_PER_ANON ARTIFACT_QUOTA_BYTES_PER_ANON ARTIFACT_ANON_SITE_TTL_DAYS ARTIFACT_AUDIT_RETENTION_DAYS ARTIFACT_NOTIFICATION_RETENTION_DAYS ARTIFACT_VIEW_RETENTION_DAYS ARTIFACT_PORT POSTGRES_PORT; do
  v="${!k:-}"
  if [ -n "$v" ] && ! [[ "$v" =~ ^[0-9]+$ ]]; then err "$k=$v is not a plain number. Numeric variables accept only byte counts / integers; a value like 50MB is silently ignored."; fi
done

if [[ "${ARTIFACT_AUDIT_RETENTION_DAYS:-0}" =~ ^[0-9]+$ ]] && [ "${ARTIFACT_AUDIT_RETENTION_DAYS:-0}" -gt 3650 ]; then
  err "ARTIFACT_AUDIT_RETENTION_DAYS must be between 0 and 3650; invalid values disable audit cleanup."
fi

# ---- who may create ------------------------------------------------------------------------
policy="${ARTIFACT_CREATE_POLICY:-}"
if [ -z "$policy" ]; then policy=$([ -n "${PUBLISH_API_TOKEN:-}" ] && echo token || echo open); fi
oidc_ok=0; [ -n "${ARTIFACT_OIDC_ISSUER:-}" ] && [ -n "${ARTIFACT_OIDC_CLIENT_ID:-}" ] && [ -n "${ARTIFACT_OIDC_CLIENT_SECRET:-}" ] && oidc_ok=1
case "$policy" in
  open)
    if [ -n "$url" ]; then
      wrn "Create policy open: anyone who can reach the service can upload. Fine for internal use; for public deployments set ARTIFACT_CREATE_POLICY=login (with OIDC) or token."
    else ok "create policy: open"; fi ;;
  login)
    if [ $oidc_ok -eq 1 ]; then ok "create policy: login (OIDC ${ARTIFACT_OIDC_ISSUER})"; else err "ARTIFACT_CREATE_POLICY=login needs all three OIDC settings (ISSUER / CLIENT_ID / CLIENT_SECRET). Without an IdP, switch to token (with PUBLISH_API_TOKEN; only scripts/agents can publish) or open (internal networks)."; fi ;;
  token)
    if [ -n "${PUBLISH_API_TOKEN:-}" ]; then ok "create policy: token (drag-and-drop uploads in the web UI will get 401; only scripts/agents can publish)"; else err "ARTIFACT_CREATE_POLICY=token but PUBLISH_API_TOKEN is empty."; fi ;;
  *) err "ARTIFACT_CREATE_POLICY=$policy is not recognised; valid values are open / login / token." ;;
esac
if [ -n "${ARTIFACT_ENFORCE_OWNERSHIP:-}" ]; then
  info "ARTIFACT_ENFORCE_OWNERSHIP is deprecated and ignored; RBAC is always enforced."
fi
if [ $oidc_ok -eq 1 ] && [ -z "$url" ]; then err "ARTIFACT_PUBLIC_URL is required when OIDC is configured; the callback URL is derived from it."; fi
case "${ARTIFACT_DEFAULT_VISIBILITY:-}" in
  '') [ -n "$url" ] && info "ARTIFACT_DEFAULT_VISIBILITY is not set: new sites default to private (links 404 for others until shared). For internal use where links should open directly, set it to public." ;;
  public|unlisted|private) ok "default visibility: ${ARTIFACT_DEFAULT_VISIBILITY}" ;;
  *) err "ARTIFACT_DEFAULT_VISIBILITY=${ARTIFACT_DEFAULT_VISIBILITY} is not recognised; valid values are public / unlisted / private." ;;
esac

# Analytics defaults to the existing public URL; an explicit list supports domain aliases.
if [ -n "${ARTIFACT_GA_MEASUREMENT_ID:-}" ]; then
  [[ "$ARTIFACT_GA_MEASUREMENT_ID" =~ ^G-[A-Z0-9]+$ ]] || err "ARTIFACT_GA_MEASUREMENT_ID must be a G- measurement ID."
  if [ -z "${ARTIFACT_GA_HOSTS:-}" ] && [ -z "$url" ]; then err "GA4 needs ARTIFACT_PUBLIC_URL or ARTIFACT_GA_HOSTS to identify the allowed hostname(s)."; fi
  if [[ "${ARTIFACT_GA_HOSTS:-}" == *://* || "${ARTIFACT_GA_HOSTS:-}" == */* ]]; then err "ARTIFACT_GA_HOSTS accepts hostnames, not URLs or paths."; fi
fi

# Trimmed like src/lib/config.ts, so doctor and the app accept the same values.
glama_claim="$(printf '%s' "${ARTIFACT_GLAMA_CLAIM:-}" | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"
if [ -n "$glama_claim" ]; then
  [[ "$glama_claim" =~ ^glama_claim_[A-Za-z0-9_-]+$ ]] || err "ARTIFACT_GLAMA_CLAIM must be the glama_claim_… value from Glama's claim dialog."
fi

# ---- optional services ---------------------------------------------------------------------
if bundled_gotenberg; then ok "document conversion: bundled Gotenberg (${GOTENBERG_IMAGE:-gotenberg/gotenberg:8})";
elif [ -n "${GOTENBERG_URL:-}" ]; then ok "document conversion: external ${GOTENBERG_URL}";
else info "document conversion: off (Office documents show as download cards; set ARTIFACT_WITH_GOTENBERG=on to enable)"; fi
if bundled_caddy; then
  if [ -z "${ARTIFACT_DOMAIN:-}" ]; then err "ARTIFACT_WITH_CADDY=on requires ARTIFACT_DOMAIN."; else
    ok "proxy: bundled Caddy, domain ${ARTIFACT_DOMAIN} (ports 80/443 must be free and reachable from the internet)"
    if [ -n "$url" ] && [[ "$url" != "https://${ARTIFACT_DOMAIN}${mount}" ]]; then wrn "ARTIFACT_PUBLIC_URL and ARTIFACT_DOMAIN do not match ($url vs https://${ARTIFACT_DOMAIN})."; fi
  fi
else
  info "proxy: not bundled (point your existing reverse proxy at ${ARTIFACT_BIND:-127.0.0.1}:${ARTIFACT_PORT:-4300})"
fi

# ---- ports ---------------------------------------------------------------------------------
port_busy() {
  if command -v ss >/dev/null 2>&1; then ss -Hltn 2>/dev/null | awk '{print $4}' | grep -qE "[:.]$1\$";
  elif command -v lsof >/dev/null 2>&1; then lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1;
  else return 1; fi
}
# A port held by one of OUR containers (a previous `make up`) is fine; anything else gets a warning.
ours_port() { docker ps --format '{{.Names}} {{.Ports}}' 2>/dev/null | grep -E '^artifact-site(-postgres|-caddy)? ' | grep -qE "[:.]$1->"; }
for p in "${ARTIFACT_PORT:-4300}" $(bundled_postgres && echo "${POSTGRES_PORT:-55432}") $(bundled_caddy && echo "80 443"); do
  if port_busy "$p" && ! ours_port "$p"; then wrn "Port $p is already in use by another process."; fi
done

if [[ "${ARTIFACT_VIEW_RETENTION_DAYS:-0}" =~ ^[0-9]+$ ]]; then
  view_retention_days="${ARTIFACT_VIEW_RETENTION_DAYS:-0}"
  if [ "$view_retention_days" -ne 0 ] && { [ "$view_retention_days" -lt 7 ] || [ "$view_retention_days" -gt 3650 ]; }; then
    err "ARTIFACT_VIEW_RETENTION_DAYS must be 0 or between 7 and 3650; invalid values disable cleanup"
  fi
fi

# Slow read diagnostics are optional, but malformed values should not silently fall back.
if ! [[ "${ARTIFACT_PERF_LOG_MS:-1000}" =~ ^[0-9]+$ ]]; then
  err "ARTIFACT_PERF_LOG_MS must be a non-negative integer (0 disables diagnostics)."
fi

if [[ "${ARTIFACT_NOTIFICATION_RETENTION_DAYS:-90}" =~ ^[0-9]+$ ]] && { [ "${ARTIFACT_NOTIFICATION_RETENTION_DAYS:-90}" -lt 1 ] || [ "${ARTIFACT_NOTIFICATION_RETENTION_DAYS:-90}" -gt 3650 ]; }; then
  err "ARTIFACT_NOTIFICATION_RETENTION_DAYS must be between 1 and 3650."
fi

if [[ -n "${ARTIFACT_ARCHIVE_READER:-}" && "$ARTIFACT_ARCHIVE_READER" != /* ]]; then
  err "ARTIFACT_ARCHIVE_READER must be an absolute path inside the application runtime."
fi

# ---- plan ----------------------------------------------------------------------------------
echo
info "compose files: $(compose_files)"
if [ $errors -gt 0 ]; then echo; fail "$errors error(s), $warnings warning(s). Fix .env and rerun make doctor."; exit 1; fi
if [ $warnings -gt 0 ]; then echo; warn "$warnings warning(s); startup is not blocked."; fi
exit 0
