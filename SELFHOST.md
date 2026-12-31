# Single-machine deployment (docker compose)

One Linux machine, one `.env`, one `make up`. Suited to intranet use and small-team deployments on the public internet. For multi-replica / high availability see [DEPLOY.md](DEPLOY.md) (external Postgres + object storage).

## How it works, in one sentence

`make up` reads `.env` and **fills in whatever you left blank**:

| In your .env… | Result |
| --- | --- |
| `ARTIFACT_DATABASE_URL` empty | A bundled Postgres 18 container, data under `POSTGRES_DATA_PATH` |
| `ARTIFACT_DATABASE_URL` set | Your database is used, no container started |
| `ARTIFACT_S3_BUCKET` empty | Uploaded files are written to the host directory `ARTIFACT_DATA_PATH` |
| `ARTIFACT_S3_BUCKET` set, with the key pair or an AWS identity | Files go to the bucket ([AWS identities](#run-on-aws-with-iam-identities) need no stored keys) |
| `ARTIFACT_WITH_GOTENBERG=on` | Additionally starts a Gotenberg so office documents can be previewed online |
| `ARTIFACT_WITH_CADDY=on` + `ARTIFACT_DOMAIN` | Additionally starts a Caddy that issues certificates automatically and takes ports 80/443 |

All four "database × files" combinations are valid. **Postgres is the only metadata store** — SQLite serves tests only; setting `ARTIFACT_DB_DRIVER=sqlite` in production refuses to start.

> **Upgrading from a pre-release SQLite deployment**: this version **does not migrate** SQLite data. Sites from the old database will not appear in Postgres; `make up` removes the old container as an orphan and leaves the old named volume (`*_artifact-data`) unmounted. `make doctor` warns when it detects these leftovers. To keep the old data, copy `sites.sqlite` and `sites/` out of the old volume before upgrading (`docker cp <old-container>:/data ./old-data`).

`make doctor` prints the final plan; after `make up` the application log also has a few lines starting with `[runtime]` that say what is in use.

## Prerequisites

- Linux + Docker 24 or later + docker compose plugin 2.24 or later (`docker compose version`).
- A domain name pointing at this machine (public deployment); machines in mainland China need an ICP filing to serve a domain on 80/443.
- Whether the machine can reach Docker Hub and the official npm registry decides how the image gets there; see "Where the image comes from" below.

## First deployment

```bash
git clone https://github.com/lexmount/artifact-site.git && cd artifact-site
cp .env.example .env
${EDITOR:-vi} .env    # at minimum: ARTIFACT_PUBLIC_URL, ARTIFACT_CREATE_POLICY (an empty database password is generated automatically)
make doctor           # see what it complains about
make build up         # build image → preflight → start containers → wait for health
```

The example defaults to a localhost-only anonymous trial with private visibility. Creators can view their work and explicitly enable link access in Sharing. Independent share links remain an advanced option. RBAC is always enforced; `ARTIFACT_ENFORCE_OWNERSHIP` is deprecated and ignored. Anonymous sites accept their creating browser or management token, subject to the anonymous policy; account-owned sites use account roles. Upgrade all replicas together; old authorization binaries must not keep serving writes. Existing personal and MCP OAuth credentials remain valid. Keep an existing deployment's `.env` when upgrading.

The three decisions that matter most in `.env`:

1. **`ARTIFACT_PUBLIC_URL`**: the preferred public address. Single-endpoint deployments also derive authentication from it. For a domain change, use the migration procedure below instead of changing it abruptly.
2. **`ARTIFACT_CREATE_POLICY`**: do not leave it at `open` on a public deployment — that lets anyone upload HTML to your machine. `login` needs the OIDC settings in section four; with `token`, drag-and-drop upload in the browser returns 401 and only scripts and agents can publish.
3. **Where the data lives**: `ARTIFACT_DATA_PATH` and `POSTGRES_DATA_PATH` default to directories under the repository (`./data`, `./pgdata`); if the repository itself is cloned on the data disk there is nothing to change. These two directories are all of the data.

## Where the image comes from

`make up` needs the image `ARTIFACT_IMAGE` (default `artifact-site:local`) to already exist on this machine. Three ways:

| Situation | What to do |
| --- | --- |
| The server can reach Docker Hub and npm | `make build` (build arguments come from `NODE_IMAGE` / `NPM_REGISTRY` in .env and can point at a mirror) |
| The server's outbound network is unreliable (common in mainland China) | `make image` on a dev machine (linux/amd64 by default) → copy `dist/*.tar.gz` to the server → `make load FILE=…` |
| You have an image registry | `ARTIFACT_IMAGE=registry.example.com/artifact-site:1.2.3` in `.env` → `make pull` |

`make image` requires the dev machine's Docker to be able to build amd64 (Docker Desktop / colima can by default).

## Behind a reverse proxy

When not using the bundled Caddy, point your existing reverse proxy at `127.0.0.1:4300`. The app produces its own CSP, Referrer-Policy and other security headers, so the proxy needs no extra configuration, but it **must** pass the client IP through (rate limiting depends on it) and allow a large enough request body (the default upload limit is 300MB; lower it with `ARTIFACT_MAX_BYTES`):

Caddy:

```
artifacts.example.net {
    reverse_proxy 127.0.0.1:4300 {
        flush_interval -1
    }
}
```

Nginx:

```nginx
server {
    listen 443 ssl http2;
    server_name artifacts.example.net;
    client_max_body_size 400m;
    location / {
        proxy_pass http://127.0.0.1:4300;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 300s;
        proxy_buffering off; # Stream Next.js loading boundaries immediately.
    }
}
```

`X-Forwarded-Proto: https` decides whether the login cookie carries `Secure`; do not leave it out.

## Sign-in

Leave section four of `.env` empty and the service has no accounts: anyone can view, and `ARTIFACT_CREATE_POLICY` decides who can publish. To give people accounts (sites and folders that follow them across devices, named sharing, agent tokens), point the three `ARTIFACT_OIDC_*` settings at an identity provider. The quickest one is Google — an OAuth client and three lines, no code; any OIDC platform you already run works the same way. Both recipes are in [DEPLOY.md, section 1.3](DEPLOY.md#13-register-the-oidc-application-at-the-idp).

Set `ARTIFACT_OIDC_ISSUER` to the provider's exact issuer identifier, including any trailing slash.
For Authentik, this is typically `https://auth.example.com/application/o/<slug>/`.
Discovery and token issuer checks remain exact for both sign-in and back-channel logout;
only the discovery request URL removes the trailing slash before appending `/.well-known/openid-configuration`.

The signed-in account menu includes **Switch account**. It first signs out of Artifact, then
requests `prompt=login`. Cancellation or failure leaves the browser signed out. Signed-out users
see only **Sign in / Sign up**; after a deliberate local sign-out, this also requests `prompt=login`.
Fresh visits and ordinary sign-in without a local opt-out can still reuse the IdP session.
The IdP must support forced authentication and allow a different identity on its sign-in screen.
Upstream social/enterprise providers may still reuse their own sessions; account selection there
is provider-specific. Local sign-out revokes both browser session credentials, and other tabs
refresh their identity through the existing account-change signal. This does not sign out other
applications or other browsers.

With OIDC configured, anonymous browser visits automatically try authorization with `prompt=none`.
The provider must honor this parameter: an existing identity-provider session can sign the visitor
in without a login form; otherwise the visitor returns to the original page as a guest. Each page
load makes one automatic-sign-in decision on its initial account lookup, with a 60-second retry
guard across redirects and reloads. Later focus or storage refreshes never start automatic navigation. Browser session
storage must be available for automatic attempts; manual sign-in remains available without it.
Local sign-out sets an application-scoped opt-out cookie (up to 400 days, subject to browser cookie
retention). Only a successful explicit sign-in clears it; starting or cancelling sign-in does not.
This does not end the identity-provider session or sign out other applications. Applications sharing the same host must use distinct session and OIDC flow
cookie names. Each silent attempt has its own short-lived flow cookie, isolated from other tabs
and interactive login. A validated silent callback preserves any already-established application
session rather than replacing the selected account. Explicit sign-in and local sign-out cancel
pending silent completions through one-use database records. Automatic sessions use a separate,
lower-priority cookie: even an already-completed response delivered late cannot overwrite an
explicit session, and every request honors the local opt-out before accepting an automatic
session. Local sign-out revokes and clears both session cookies. The existing back-channel
logout receiver is unchanged.

## Administration


### Tenant administration

Use **Administration → Tenant management** to create tenants, edit their names, enable or
disable them, and manage existing users as members or administrators. Tenant names can repeat;
English identifiers are globally unique (case-insensitive), use 2–63 lowercase letters, digits
or hyphens starting with a letter, and cannot be changed after creation. The server generates
opaque internal IDs. Existing tenant IDs are preserved and become their initial identifiers.
The `init` and `anonymous` identifiers are reserved; system tenants cannot be disabled.
Platform administrators can re-enable an `init` tenant disabled before this protection was introduced.

**Administration → Users → Change default tenant** changes the destination for future publishing
requests that omit an explicit tenant. It adds missing membership as an ordinary member, preserves
an existing role, and leaves all previous memberships, roles, artifacts and shares unchanged.
Disabled accounts can also have their default changed before old membership is removed; their
disabled state and revoked credentials remain unchanged. The default change itself is not a transfer
or an offboarding operation. Explicit tenant IDs remain supported by API and
MCP clients; old-artifact updates and already-started uploads retain their original tenant.
An account's default must be changed before removing that membership. Disabling a tenant blocks
its artifact access and publishing without automatically changing users' defaults. Member removal
also requires ownership handover and must preserve an active administrator.

`POST /api/tenants` accepts `name`, `slug`, and `adminEmail` (or `adminUserId`) and returns the
generated `id` and normalized `slug`. Use the internal `id`, not `slug`, in existing tenant API
paths and publishing parameters. `PATCH /api/admin/users/:id/tenant` accepts `{ "tenantId": "…" }`.
Both operations require platform administrator credentials; browser writes require same-origin
CSRF validation. Default changes record the previous and next IDs and whether membership was
added in the tenant audit trail.

Name administrators by sign-in e-mail (`ARTIFACT_ADMIN_EMAILS=you@example.net,ops@example.net`) and they get the administration console at `/admin` (an entry appears in the account menu) and its API: users with their site count and storage, disabling an account (sign-in refused, sessions and agent tokens revoked), taking a site down (served to its owner only; visitors get 410), deleting and restoring sites, and running maintenance. Every act is recorded. Administrators can also open a known site by its exact address, private ones included, to judge a report — reading only, never editing as the owner, and every such opening of non-public content is written to the same log, so "staff can access your data" means on purpose and on the record — and the owner can check: every site's More menu has "Administrator activity", the owner's view of that log (what happened and when, with the reason; not who). `PUBLISH_API_TOKEN` as a Bearer remains an administrator for scripts.

A deleted site is soft-deleted: its files stay `ARTIFACT_DELETED_RETENTION_DAYS` (30 by default) so it can be restored, then a purge removes them. The purge runs on its own about once an hour on any replica that sees traffic, or on demand from the console.

## Quotas and anonymous sites

The whole "who may do what" group — who can create, what an anonymous creator may do, the default visibility, the anonymous-site expiry, the quota caps and the three MCP OAuth knobs — is editable from the console at `/admin/settings` and takes effect without a rebuild; a console value overrides the environment variable, and "Use environment" hands control back. The variables below still work and are what a Docker `.env` deployment uses.

The simplest public posture is one switch: **Sites created without an account → Read-only until signed in**. Anyone can drop a file and get a link they can open; editing, sharing and deleting ask for a sign-in, after which the site belongs to that account (the browser's earlier sites move over automatically). Pair it with an expiry so unclaimed sites do not pile up.

Everything is unlimited until you say otherwise. On a deployment where strangers can publish, set caps: `ARTIFACT_QUOTA_SITES_PER_USER` / `ARTIFACT_QUOTA_BYTES_PER_USER` for accounts and `ARTIFACT_QUOTA_SITES_PER_ANON` / `ARTIFACT_QUOTA_BYTES_PER_ANON` for anonymous browsers (every version counts towards the bytes; a write over the cap is refused with `403 quota_exceeded`, and the users view shows usage against the cap). Anonymous browsers can reset their id, so the real backstop is `ARTIFACT_ANON_SITE_TTL_DAYS`: a site published without an account is removed that many days after its last change unless its creating browser signs in and adopts it — the creator sees the date on the site, and the removal is an ordinary delete an administrator can undo within the retention window.

## Verifying the deployment

```bash
BASE=$(grep '^ARTIFACT_PUBLIC_URL=' .env | cut -d= -f2)
curl -sS -o /dev/null -w '%{http_code}\n' "$BASE/"                # 200
curl -sS "$BASE/for-agents.md" | grep -m1 'Base URL'                # must be your own domain
```

Then upload an HTML file in the browser (logging in first, or carrying a token, as `ARTIFACT_CREATE_POLICY` requires): it should open and be editable. Open the same link in a different, logged-out browser: what is visible follows the visibility setting, and clicking edit is refused.

`make ps` shows container status, `make logs` the application log.

## Day-to-day operations

| Command | What it does |
| --- | --- |
| `make up` | Start, or apply configuration changes (runs doctor first) |
| `make restart` | Recreate only the app container (after changing `.env`; changing `ARTIFACT_S3_*` requires a restart) |
| `make down` | Stop all containers, data is kept |
| `make logs` / `make ps` | Logs / status |
| `make backup` | Back up to `backups/<timestamp>/` |
| `make restore FROM=backups/<timestamp>` | Restore (stops the app first; the existing file directory is renamed and kept) |
| `make psql` | Open the database |
| `make upgrade` | `git pull` + rebuild the image + stop then start (when the server can build) |
| `make upgradecn` | The same upgrade using the USTC Debian package mirror |

`make upgradecn` switches only Debian package downloads during the build; GitHub, Node image
and npm downloads keep their existing configuration. It preserves APT signature verification
and the `.env` subpath settings, including `/artifact-site`, without patching deployment files.
Mirrored security updates may lag behind the official source. `make upgrade` keeps the default sources.

If the server cannot build the image, upgrading is: `make image` on the dev machine → copy the bundle → `make load FILE=…` → `make up`. The image name for that version must match `ARTIFACT_IMAGE` in `.env`.

## Backups

`make backup` produces:

- `db.dump`: the metadata from `pg_dump -Fc` (the bundled database is dumped inside its container; an external one via a one-off container)
- `files.tar.gz`: the file directory, archived (only when files are stored locally)
- `manifest.txt`: a summary of the configuration at that time

When files are in an S3 bucket the bucket contents are **not** copied — use the bucket's own versioning or cross-region replication. Backing up only one side cannot be restored: database only gives you a pile of records pointing at files that do not exist; files only means no site can be listed.

Recommended: a daily `make backup` from cron, with `backups/` synced somewhere else.

## Run on AWS with IAM identities

On AWS the server needs no stored secret for S3 or for Postgres: it can use the identity AWS gives the
workload. The two halves are independent, and each is off until you set it.

### S3 without access keys (EKS Pod Identity, IRSA, task and instance roles)

Leave `ARTIFACT_S3_ACCESS_KEY_ID` and `ARTIFACT_S3_SECRET_ACCESS_KEY` **both empty** and the S3 client uses
the AWS SDK's default credential chain, which renews its own temporary credentials. A half-set pair is refused
at startup, so a typo cannot silently fall back to the chain. For AWS S3 itself leave `ARTIFACT_S3_ENDPOINT`
empty and set the bucket and region:

```bash
ARTIFACT_S3_BUCKET=my-artifact-bucket
ARTIFACT_S3_REGION=eu-west-1
```

The identity comes from the platform, not from this app:

| Platform | What gives the container credentials |
| --- | --- |
| EKS Pod Identity | A Pod Identity association between the pod's service account and an IAM role. EKS injects `AWS_CONTAINER_CREDENTIALS_FULL_URI` and `AWS_CONTAINER_AUTHORIZATION_TOKEN_FILE`. |
| EKS IRSA | The service account annotation `eks.amazonaws.com/role-arn`. EKS injects `AWS_ROLE_ARN` and `AWS_WEB_IDENTITY_TOKEN_FILE`; the SDK exchanges the token at STS. |
| ECS / EC2 | The task role, or the instance profile. |

The pod must use the annotated or associated service account. The role needs `s3:ListBucket` on the bucket and
`s3:GetObject`, `s3:PutObject` and `s3:DeleteObject` on `bucket/*`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": "s3:ListBucket", "Resource": "arn:aws:s3:::my-artifact-bucket" },
    { "Effect": "Allow", "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"], "Resource": "arn:aws:s3:::my-artifact-bucket/*" }
  ]
}
```

`make doctor` cannot test the identity, because it lives in the cluster; the first upload or read is what proves
it, so check one after deploying. The five-minute download links are signed with the role's current temporary
credentials. Changing `ARTIFACT_S3_*` still requires a restart.

### Postgres without a password (Amazon RDS IAM authentication)

Set `ARTIFACT_DATABASE_AUTH=rds-iam` and give the server a URL with **no password**:

```bash
ARTIFACT_DATABASE_AUTH=rds-iam
ARTIFACT_DATABASE_URL=postgres://artifact_app@mydb.abc123.us-east-1.rds.amazonaws.com:5432/artifact_hub?sslmode=verify-full
```

For every new database connection the server signs a short-lived (15 minute) IAM authentication token locally,
with no network call, and sends it as the password. Open connections are not affected when a token expires, and a
process with no usable AWS credentials fails at startup instead of serving. The server refuses, at boot and in
`make doctor`, a URL that has a password, names no user, does not request TLS (`sslmode=require`, `verify-ca`
or `verify-full`), or sets `host`, `port`, `user`, `password` or `uselibpqcompat` as a query parameter.

The AWS region comes from the RDS host name (`…us-east-1.rds.amazonaws.com`, including Aurora cluster, reader and
RDS Proxy endpoints). Only a custom DNS name, such as a CNAME, needs `AWS_REGION` (or `AWS_DEFAULT_REGION`) set to the
instance's region.

Before you switch:

1. Turn on IAM database authentication for the RDS instance.
2. Create the database user and grant it the `rds_iam` role, then the rights the app needs, including creating tables:
   `CREATE USER artifact_app WITH LOGIN; GRANT rds_iam TO artifact_app;`. A user with `rds_iam` can no longer
   sign in with a password.
3. Give the workload an identity (Pod Identity, IRSA, a task role or an instance profile) that allows
   `rds-db:connect` on `arn:aws:rds-db:<region>:<account>:dbuser:<db-resource-id>/<database-user>`.
4. Trust the RDS certificate authority. The image does not include it. Download the
   [Amazon RDS CA bundle](https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem), mount it into the
   container, and point the URL at it with `&sslrootcert=/path/to/global-bundle.pem`, or set
   `NODE_EXTRA_CA_CERTS=/path/to/global-bundle.pem`. The Postgres driver verifies the server certificate for
   `sslmode=require`, `verify-ca` and `verify-full` alike (it treats them all as `verify-full`), so all three fail the
   TLS handshake without the bundle. `uselibpqcompat` is refused, because it makes `require` encrypt without verifying.

`make backup`, `make restore` and `make psql` run `pg_dump`, `pg_restore` and `psql` from the host with the URL, so
they cannot authenticate with a token the app signs; they stop with a message saying so. Back up RDS with its
automated backups and snapshots.

## FAQ

- **`make up` reports "the app failed to start" and exits**: look at the last few `[runtime] FATAL` lines it printed; usually a misspelt variable or an invalid combination. `make doctor` catches the vast majority in advance. The container keeps retrying, so fix .env and run `make up` again.
- **The bundled database is up but the app cannot connect (log says `password authentication failed`)**: `POSTGRES_PASSWORD` was changed after the database was initialised. The password in the database does not follow .env; use `make psql` and `ALTER ROLE artifact_hub PASSWORD '…'` to bring them in line, or change it back.
- **Drag-and-drop upload in the browser returns 401**: `PUBLISH_API_TOKEN` is set (or the policy is `token`). This is by design; clear it on intranet deployments.
- **Clicking login gets stuck on the IdP page**: the callback address is not on the IdP's allow list; register `<ARTIFACT_PUBLIC_URL>/api/auth/callback` verbatim. This app will not log anything.
- **Uploading a large file returns 413**: check who sent the response. HTML error page = the reverse proxy refused it, raise the body limit; JSON = the app refused it, adjust `ARTIFACT_MAX_BYTES`.
- **Moving to another machine**: run `make up` once on the new machine so it creates the directories, `make down`, copy `backups/` over and `make restore`; or simply move the two data directories over as a whole and then `make up`.
- **`WARN: /data is not a mounted volume` in the log**: only appears when no directory is mounted. It will not appear with `make up`; if it does, `ARTIFACT_DATA_PATH` did not take effect.


## Remote MCP

`POST /mcp` serves stateless Streamable HTTP using the same business permissions as the HTTP
API. Forward Authorization, Accept and Content-Type through your reverse proxy. Do not cache
responses. GET and DELETE return 405 because there is no persistent server-side MCP session.
Requests are capped at 2 MiB; large files use 256 KiB decoded chunks through MCP tools.
Upload drafts use the configured storage and database and expire after six hours.

### Optional MCP Apps previews

Set `ARTIFACT_MCP_APPS=on` on every replica and set `ARTIFACT_PUBLIC_URL` to the exact
client-facing base URL, including any mount. Use HTTPS outside local testing. Forward
`Mcp-Session-Id` on both responses and requests, then reconnect the client. This header
carries only the negotiated display preference. Each MCP call still needs its own bearer.
Keep the application's preview CSP and allow the host to frame `/api/preview/`.

Use trusted clients that advertise `text/html;profile=mcp-app` under
`io.modelcontextprotocol/ui`, enforce tool visibility and keep private tool metadata
out of the model context and transcripts. The host needs to support server tool calls
from the app and nested frames to the public origin. See [Inline previews](docs/MCP.md#inline-previews)
for the supported formats and a quick check.

The app receives a five-minute, read-only preview URL. Anyone holding it can read that
version until expiry or revocation. Exclude preview URLs and private tool metadata from
logs. Each resource request checks access again. Setting `ARTIFACT_MCP_APPS=off` (the
default) and restarting all replicas blocks further reads, including from existing URLs.
Previously loaded content stays visible.

### Authentication

Every MCP request requires a valid Bearer token, including discovery: an OAuth access token the
client obtained by signing in (ChatGPT, Claude and every client that implements MCP
authorization — the app is its own authorization server, see [MCP.md](docs/MCP.md)), a
personal token, or the operator token. Browser cookies do not authenticate MCP. For the OAuth
path the reverse proxy must pass `/.well-known/*` and `/oauth/*` through untouched (no
dot-file deny rule, no caching). `ARTIFACT_PUBLIC_URL` must be the exact base address clients
use, because tokens are bound to it. For a subpath deployment, configure the build prefix and
exact discovery rewrites described in [Domain and subpath migration](#domain-and-subpath-migration).
OAuth requires OIDC sign-in; its three knobs (client host
allow-list, dynamic registration, extra application schemes) live in the console next to the
other policies. Personal tokens are created in the Agent guide or My sites
and may be revoked immediately. Without OIDC, configure PUBLISH_API_TOKEN and supply it only
to trusted operators; keep ARTIFACT_CREATE_POLICY=open explicit if anonymous browser creation
should remain enabled. Operator tokens have no personal site list. Their new sites have no anonymous owner, so
anonymous-browser quotas and expiry do not apply. MCP operations use the ordinary per-token
rate budget; byte-transfer chunks and pre-authentication IP admission use 12 times that budget.
Internal HTTP dispatch does not count twice. See the rate-limit details in MCP.md before tuning.

See [MCP.md](docs/MCP.md) for client setup and migration from local stdio.

Open claiming by site URL is disabled. Personal-token uploads are assigned at creation; administrators can assign operator-created or historical unowned sites through authorized ownership transfer. Original-browser adoption on sign-in remains available.

### Administrator assignment of unowned sites

The administration console has no global site browser. `GET /api/admin/sites` is retired
and returns 410, including for operator tokens. Authorization resource search lists only
sites the account owns or has a site-administrator grant assigned directly to that user;
group grants and platform or tenant management roles do not expand that list. The Authorization console also accepts one exact
site address or ID with a management reason, using the same permission gates and audit trail.
Lookups using elevated management or operator authority record `site.management`; owner
and explicit site-administrator lookups record `site.lookup`.
Tenant details (`GET /api/tenants/<id>`) return workspace governance events only, without a
`sites` collection or site audit events. Global admin logs and overview activity include
non-site events and the signed-in administrator's own site actions.
**Administration → System → Action log** shows up to 200 events and accepts an exact user
or site ID, or a system target (`settings`, `purge-deleted`, `sweep-uploads`, `reconcile`,
`expire-anonymous`, `backfill-text`, `prune-audit`). Existing user IDs and these system targets
filter non-site events without a management reason. Unknown IDs, slugs, and site IDs without
a valid reason return the same HTTP 404 response, so an invalid reason cannot reveal whether
a site exists. Reading a known site's full records also records the read;
`GET /api/admin/log?target=<site-id>` accepts the reason in `x-management-reason` and records
a `site.audit.read` event before returning the records. Operator tokens see no site events
in global audit views. The System viewer refreshes only the unfiltered log after maintenance;
filtered history stays in place until explicitly reloaded, without replaying an earlier reason.

Open **Administration → Site actions**, enter the known site address, slug or ID and a reason,
and choose **Load known site**. This explicit lookup is audited and returns only that site's
management metadata. Site comments/edit URLs, deep file paths such as `/s/<slug>/docs/page.html`,
and `/v/<token>` links also identify a single site. Revoked or expired share links remain usable
as historical report identifiers, with independent management authorization and a recorded reason;
they never restore share access. App-relative paths work under a configured
mount prefix; full URLs must match the configured origin and mount. `/c/<token>` links are
collections, so provide an individual site address instead. There is no title search,
autocomplete or deleted-site catalog. You can
assign an unowned site, take it down, restore access, delete it, or undo a deletion before its
files are purged. Keep the site's address or ID for recovery; a signed-in administrator can
also recover the ID of their own deletion from recent administrative actions.

To assign an unowned site, choose **Assign owner** and enter the verified email of an existing,
active account, plus a required assignment reason recorded in the audit log. The stored reason
is one line, with space reserved for ` Assigned owner: <user-id>` within its 500-character limit;
longer reasons are rejected before ownership changes. Existing owners are never overwritten.
Email administrators can use these forms even when PUBLISH_API_TOKEN is unset; personal agent
tokens do not inherit these rights.

For operator scripts, POST `/api/admin/sites/<slug>/owner` with
`Authorization: Bearer <PUBLISH_API_TOKEN>` and JSON `{"email":"recipient@example.com","reason":"Verified recovery request"}`.
All three mutation handlers (PATCH, DELETE, owner assignment) accept at most 4096 body bytes.
Missing site targets return HTTP 404 with `Site not found`, including legacy slug routes;
older slug take-down/delete requests returned HTTP 400 with `No such site`, and undelete
returned HTTP 400 with `The site is not deleted`. Existing-site state errors remain HTTP 400.

The console uses stable site IDs: POST `/api/admin/sites/by-id/<site-id>/owner` for assignment,
and PATCH or DELETE `/api/admin/sites/by-id/<site-id>` for other actions. The legacy slug
endpoints remain available; both forms return 404 for a missing site. Assignment always
requires `reason`: scripts that previously sent only `email` must add it. All mutation reasons
normalize line breaks and whitespace and reject NUL and overlong values before changing state.
Take-down and deletion require a reason; restore and undelete continue to accept an omitted
or blank reason.
This admin endpoint accepts operator tokens without Origin; browser administrators must send
a same-origin request. The separate owner-to-owner `/api/sites/<slug>/ownership` endpoint
still requires a same-origin Origin header, including when called by an operator script.

### Preview credentials

Preview credentials work without additional configuration. On first use, the server creates a random key in the shared database; every replica adopts the same key and restarts retain it. `PREVIEW_SIGNING_SECRET` is an optional initial seed only: once a key is stored, the database takes precedence over the environment.

Platform administrators can rotate the key in **Administration → Settings → Preview access key**. The console displays the last generation time, never the secret. Rotation is audited and immediately invalidates old preview credentials across all replicas; viewers refresh to obtain new credentials. Share links and login sessions remain valid. Public current-version previews use stable credential-free asset URLs. Include the database in normal backups; restoring an old database also restores its preview key.

### Audit retention

Platform administrators configure **Administration → Settings → Audit log retention (days)** for all three audit tables. The default is **0 (keep forever)**; valid values are 0–3650 whole days. A console value is persisted in the global `settings` table and overrides `ARTIFACT_AUDIT_RETENTION_DAYS`; “Use environment” removes the override. Every change is audited. Settings-change and maintenance entries follow the same retention window as other administrator logs. Cleanup reads the current persisted value inside its deletion transaction, without the policy cache, and serializes with settings updates across replicas.

The request-driven maintenance tick runs at most once an hour per process when create or search routes are used. Each tick drains expired records in batches of up to 1,000 **per table**, until no batch is full or a 20-second budget is consumed. Each batch has its own transaction, releases the RBAC lock and re-reads retention; queued policy changes can stop or adjust subsequent batches. The budget is soft: an in-flight batch finishes before stopping. Idle deployments do not run a timer; remaining backlogs resume on the next tick, so retention is a target rather than an exact expiration deadline. **Administration → System → Prune expired audit logs** runs the same budgeted job on demand (`POST /api/admin/maintenance` with `{"task":"prune-audit"}`). Only the `reconcile` maintenance task supports `dryRun: true`; all other tasks reject it before execution. Records exactly at the cutoff are retained. Increasing retention or setting it to 0 cannot recover deleted records; database backups have their own retention policy.

## Publication recovery

The metadata migration adds `publish_operations`. Site/version writes and their idempotency results
commit in the same database transaction, so all replicas can recover a lost response. Results have
seven-day retention; expired key hashes remain as tombstones to prevent accidental reuse. Expired
result payloads are cleared lazily on subsequent keyed writes. Staged upload bytes still expire after
six hours, independently of result retention. Back up this table with the rest of the database.

File PUTs have a separate per-process rate-limit bucket with 12 times the configured write burst
and refill rate. They do not consume creation/commit tokens. Gateway body and timeout limits still
apply to each file; a streamed upload does not bypass the gateway. Keep the inline request ceiling
as a memory safeguard rather than raising it to accommodate an entire project.

## Optional GA4 analytics

Set `ARTIFACT_GA_MEASUREMENT_ID` to your `G-` measurement ID. The allowed hostname
defaults to the existing `ARTIFACT_PUBLIC_URL`, so a single-domain instance needs
no additional domain configuration. For multiple aliases on one instance, set
`ARTIFACT_GA_HOSTS` to the complete comma-separated list of allowed hostnames
(this overrides the default). Separate instances may share the same measurement
ID and each use their own `ARTIFACT_PUBLIC_URL`.
These are runtime settings: restart/recreate the app with the new environment; no
image rebuild is needed for configuration changes. An empty ID disables analytics.
A malformed ID logs one warning and disables analytics without breaking the site;
`make doctor` still reports the configuration error.
Unlisted hosts do not load the Google script or send events. Keep development and
test hosts out of this list. Each installation supplies its own ID.

Use one GA4 web stream for the product's domains. Disable Enhanced Measurement in
that stream: the app sends page views explicitly on pathname changes. For journeys
between different root domains, configure cross-domain measurement in GA4's
Google tag settings and verify linker parameters survive redirects. Sharing a
measurement ID alone does not merge anonymous users across domains.

Campaign links keep three tags. On the landing URL, `utm_source`, `utm_medium` and
`utm_campaign` are trimmed and lowercased; each survives only if it then matches
`[a-z0-9._-]` and is at most 40 characters long. Otherwise that tag alone is dropped
and its part of the attribution is lost; only a link that loses every tag falls back
to referrer-based attribution, which for chat apps and email means direct traffic.
Separate words with `-`: link builders often encode spaces as `+` or `%20`
(`utm_campaign=spring+sale`), and such values never survive, nor do non-ASCII ones.
The surviving tags are appended to the first `page_view` of each full page load, so
GA4 can attribute visits from sources that send no referrer, such as chat apps and
email. Later page views, other events, the global page context and referrers never
carry them. Every other query parameter, including `utm_term`, `utm_content` and ad
click IDs, is still discarded.

The browser sends `page_view`, `ui_click` (upload/login/share/download/update),
`login`, `sign_up`, `artifact_publish_success`, `artifact_update_success`,
`artifact_operation_failed`, and `share_link_copy`. `sign_up` means the first
creation of a local OIDC account, not registration at the external identity provider.
A two-minute analytics cookie carries the callback result to the browser and is
cleared after consumption during normal navigation. It is intentionally readable
and writable by JavaScript: a user can recreate it and inflate login/signup events.
It is an untrusted telemetry hint, never proof of authentication or account creation.
Signing this hint would not make GA4 browser events authoritative, since the client
can also send those events directly. Use server-side account records for trusted
signup counts, billing, authorization, or audit decisions.
Login success includes first-time sign-ins; signup is an additional event for them.
Keyboard saves and document replacement report update results; download clicks do
not imply a completed download. Failure events cover non-2xx write responses
(including conflicts) and rejected network requests, not no-op edits, preflight
validation, or UI writeback errors. Visual update success requires an actual write
and completed editor writeback. No CLI/MCP or iframe-content events are collected.
Page views start independently of the auth request; identity is attached when it
becomes available. Initial events can therefore be sent without `user_id`, even
for an already signed-in visitor. They still count as page views; this can happen
on each full page load, not just at the start of a GA4 session. The app does not
resend those events after identification, which would double-count visits.

Google documents [same-session association of events before User-ID is set](https://support.google.com/analytics/answer/9213390?hl=en).
With a reporting identity that includes User-ID (Observed or Blended), earlier
events can be associated with the user once later events carry that ID. This
reporting association is different from the original request containing a
`user_id`; do not assume the first page view is always missing from user reports,
or that setting the ID alone guarantees association without a subsequent event.
If identification never succeeds or no identified event reaches GA4, the visit
can remain anonymous. Previously collected historical data is not reprocessed.
A failed auth read leaves the login hint intact until retry or its two-minute
expiry. Verify a signed-in page reload followed by an identified interaction in
both the collect requests and processed GA4 reports when validating deployment.

Register event-scoped custom dimensions for `page_type`, `button_name`,
`upload_method`, `method`, `operation`, `error_code`, and `share_type` as needed.
Use Hostname to split domains, event reports for actions, funnel exploration for
conversion, and user exploration for individual activity. Enable debug mode with
Google Tag Assistant for DebugView, then verify in Realtime. Standard reporting
can take 24–48 hours.

Before enabling production reporting, validate both explicit and automatic events
with GA4 DebugView and the browser Network panel:

- In a fresh browser session, visit an artifact and a share URL with recognizable
  test-only slug/token/query/title markers, navigate between pages, and leave the
  page after engagement.
- Check `page_view` and automatic `session_start`, `first_visit`, and
  `user_engagement` events when emitted. Their `page_location`, `page_referrer`,
  and `page_title` must contain only the normalized values. The one exception is
  the landing `page_view` (and a `session_start` or `first_visit` derived from it),
  whose `page_location` may also carry the allowlisted campaign tags: open one test
  link with them and confirm that no later request repeats them.
- Inspect the decoded `dl`, `dr`, and `dt` fields in every Google collect request
  (including unload requests). None may contain real slugs, share tokens, query
  credentials, or user-authored titles. Verify this separately from the app's
  command-queue tests: automatic-event behavior depends on the loaded Google tag.
- Repeat across configured domains and with Enhanced Measurement disabled. Treat
  any raw value as a release blocker; command-queue tests alone do not verify live
  Google collection. Recheck after changing the tag's remote configuration.


Only internal user IDs are sent, cleared on logout. URLs retain the current origin
but replace artifact slugs/share tokens with fixed route labels. Query parameters
(apart from the three campaign tags on the landing page view, described above),
fragments, document titles, file names, content, email and raw error text are not
sent. External referrers retain only their origin. Individual artifacts cannot be
identified from the normalized page path. No preview CSP changes are needed.
Keep Enhanced Measurement off to preserve these boundaries. Network or browser
blocking can lose events; this is analytics, not an audit log. Operators should
only enable collection under their site's applicable consent/privacy policy.

### View history retention

`ARTIFACT_VIEW_RETENTION_DAYS` defaults to `0` (keep details). Set it to 7–3650 days to enable
request-driven hourly cleanup. Each tick alternates 1,000-row batches between the two view tables
until both are drained or a soft 20-second budget is consumed. Each batch releases its locks and
yields; an in-flight batch may finish after the deadline. Invalid values disable cleanup. The minimum preserves the seven-day external-audience summary. Idle deployments do not run
a timer; a backlog drains over subsequent ticks. Cleanup atomically archives counts before deleting
details, so cumulative opens do not decrease. The view history and last-open time use retained details;
old identities, IP addresses and user agents are not kept in the archived counts. Backups have their
own retention. This does not change audit-log retention.

New openings are collapsed per reader and site across direct and share links for 30 minutes. The first
entrance in that window is retained as the source. Historical rows keep their previous per-link counting
rules; deployment does not rewrite historical counts. Anonymous viewers without a browser identity fall
back to IP, so viewer counts are approximate rather than a count of individual people.

Direct viewer 404s deliberately do not distinguish a missing site from an inaccessible site.
Opening either removes that exact entrance from this browser's Recently viewed history. This means
an expired session or lost access can also remove a still-existing private site; after signing in,
owners can reopen it from My sites to record it again. Share-link login and passcode prompts keep
history. No client-visible deletion/access-denial signal is added.

## Claiming the MCP connector on Glama

If your deployment's `/mcp` endpoint is listed on [Glama](https://glama.ai/mcp/connectors) (for
example because it was published to the MCP Registry), you can claim the listing with Glama's HTTP
challenge:

1. Copy the `glama_claim_…` value from the claim dialog into `ARTIFACT_GLAMA_CLAIM` and restart the
   app.
2. Confirm `https://<your-host>/.well-known/glama.json` returns the JSON (responses are cached for
   up to 5 minutes).
3. Choose **Check HTTP challenge** in the dialog.

Keep the variable set afterwards so the ownership stays verified. Empty (the default) serves
nothing, and a malformed value logs one warning and serves nothing.

## Navigation performance

The list pages render metadata covers rather than loading every artifact in an iframe. Personal
lists include server-computed permissions and folder data; both directories use bounded SQL
pagination, title search and stable sorting. Search, folder, view and page selection live in the URL.
The browser router reuses pages for 30 seconds. Mutations refresh that cache; signing in or out
navigates the whole document. This short UI cache never replaces authorization on an API operation.

At the **public TLS terminator**, enable HTTP/2 (or HTTP/3). HTTP/1.1 between the proxy and Node is
normal and independent of the browser protocol. Caddy negotiates HTTP/2 automatically. For Nginx,
use the HTTP/2 syntax supported by your installed release. Disable response buffering as above so
loading boundaries can stream. Do not change the artifact CSP or sandbox to reduce console errors.

Run `bash scripts/deploy/performance.sh https://your-domain.example` to inspect protocol, first-byte
and full-response times without credentials. The script needs a curl build with HTTP/2 support;
otherwise it reports that limitation. A local/VPN/intercepting proxy may change protocol negotiation:
compare this result with Chrome Network's **Protocol** and **Timing** columns on the user's path.
Do not treat an anonymous curl result as a signed-in browser benchmark.

In Chrome Performance, `artifact:navigation-commit` measures a primary-navigation click to the
React route commit; `artifact:directory-ready` marks the rendered list. Resource Timing exposes
pre-request, first-byte and response phases. These markers stay local and send no telemetry.
`ARTIFACT_PERF_LOG_MS` (default `1000`, `0` to disable) logs slow standalone RBAC/directory database
queries as `[performance]` with pool wait, query duration and pool queue length. It deliberately
omits SQL, parameters, identifiers and credentials. It does not time every transaction or legacy
store method; use Postgres statistics/slow-query tooling for a full database profile.

Acceptance: at most 12 directory rows per page; zero automatic artifact preview requests; zero
per-site permission requests for signed-in lists; returning within the cache window should not
re-fetch the same list. Record navigation time separately from list readiness and preview loading.
### Collaboration notifications

Discussion authors and first-time repliers follow automatically. Explicit unfollows persist. Reply events and recipient inbox rows commit atomically with comments; no queue or external notification service is required. Browser inbox reads revalidate current discussion permissions. Notifications never contain stored comment bodies or share tokens.

Platform administrators can configure **Settings → Notification retention (days)** (1–3650, default 90), overriding `ARTIFACT_NOTIFICATION_RETENTION_DAYS`. Unlike other retention settings, `0` does not mean forever: notification retention must be 1–3650 days. Maintenance removes expired events and their inbox rows in batches, without deleting comments or subscriptions.

Authenticated visitors who comment or explicitly follow using a verified share link receive a version-specific access receipt lasting at most 30 days and no later than link expiry. Receipts are checked against the original resource tenant, current link rules, grant membership, version policy and account status. Authorization changes invalidate receipts; label changes do not. Following without independently verified access cannot issue a receipt.


## Domain and subpath migration

Each image runs one standalone Next.js process at one canonical address. Root deployments
remain the default. To deploy at `https://new.example.net/artifact-site`, build the path into
the image and set its complete public address at runtime:

```sh
docker build --build-arg ARTIFACT_BASE_PATH=/artifact-site -t artifact-site:subpath .
```

```dotenv
ARTIFACT_PUBLIC_URL=https://new.example.net/artifact-site
ARTIFACT_BASE_PATH=/artifact-site
```

`make build` and `make image` pass `ARTIFACT_BASE_PATH` from `.env` as a build argument.
It is **not a runtime switch**: setting it on an already-built root image cannot add a prefix.
For platforms without working build-argument support, select `Dockerfile.artifact-site`
as the Dockerfile (keep the repository root as the build context). It fixes the compiled
path at `/artifact-site` without requiring any build arguments:

```sh
docker build -f Dockerfile.artifact-site -t artifact-site:subpath .
```

Set runtime `ARTIFACT_PUBLIC_URL=https://new.example.net/artifact-site`, then build and
deploy the new image. The normal `Dockerfile` still defaults to the root path; other
components can keep using it. For a different prefix, build and publish an image with
the normal Dockerfile and the appropriate build argument.
Local development uses `ARTIFACT_BASE_PATH=/artifact-site npm run dev`.
The server refuses to start if the public URL's path does not match its compiled path.
The image health check automatically uses the compiled path plus `/api/auth/me`.

Use an empty build prefix and a root `ARTIFACT_PUBLIC_URL` for a root deployment. Supported
prefixes are slash-separated ASCII letters, digits, `_` and `-`, with no trailing slash.
The first prefix segment must not reuse an application route or asset directory (for example
`/api`, `/s`, `/oauth`, `/me`, `/v`, `/brand`, `/vendor` or `/_next`), including nested prefixes
such as `/api/sites`. Build, startup and `make doctor` reject these ambiguous mounts. The full
reserved list is in `config/reserved-base-paths.json`; `/artifact-site` is supported.
A public address must have no credentials, query or fragment. All generated links, callbacks,
agent instructions, OAuth issuer and MCP resource use this single address, regardless of the
incoming host. No domain allowlist, second app process or internal routing proxy is needed.

### Gateway routes

Configure these at the HTTP gateway, not in DNS:

| Incoming address | Gateway action |
| --- | --- |
| `https://new.example.net/` (exact root only) | 302 to `https://new.example.net/artifact-site/`, preserving query |
| `/artifact-site` and `/artifact-site/*` on the new host | Forward unchanged to app port 4300 |
| Old host's browser pages | 302 to the new base plus original path and query |
| Old API, MCP, OAuth and login callback routes | Retire; clients must change their configured address |

Do not redirect old API writes, token exchanges or login callbacks into the new application.
Restrict the old-page redirect to GET/HEAD, and exclude `/api`, `/mcp`, `/oauth` and
`/.well-known` (including descendants). Already-open old pages may fail until reloaded.
Keep new-host root redirects exact so they do not take over unrelated paths.
The canonical application address remains the subpath even when a visitor starts at the root.

### Public agent documentation

Every deployment serves three English documents without authentication:

| Path relative to `ARTIFACT_PUBLIC_URL` | Purpose |
| --- | --- |
| `/llms.txt` | Short documentation index with connection, CLI and MCP links |
| `/AGENTS.md` | Service-use instructions for agents; not this repository's contributor rules |
| `/for-agents.md` | Complete, versioned publishing and runtime contract |

The application substitutes its complete public address into these documents, including the
compiled prefix. For example, `ARTIFACT_PUBLIC_URL=https://new.example.net/artifact-site`
serves them at `/artifact-site/llms.txt`, `/artifact-site/AGENTS.md` and
`/artifact-site/for-agents.md`. Keep these exact document routes outside gateway sign-in
requirements; both GET and HEAD must work without cookies or credentials. They do not grant
access to private artifacts or management APIs.

If this app is also the destination of the host's root homepage, add these two **exact** root
aliases at the gateway so agents can discover its documentation. A root-mounted deployment
already serves these paths and needs no aliases:

| Incoming path | GET/HEAD redirect target (302) |
| --- | --- |
| `/AGENTS.md` | `https://new.example.net/artifact-site/AGENTS.md` |
| `/llms.txt` | `https://new.example.net/artifact-site/llms.txt` |

For Nginx, add the following to the same server block as the existing application proxy:

```nginx
location = /AGENTS.md {
    if ($request_method !~ ^(GET|HEAD)$) { return 405; }
    return 302 https://new.example.net/artifact-site/AGENTS.md;
}
location = /llms.txt {
    if ($request_method !~ ^(GET|HEAD)$) { return 405; }
    return 302 https://new.example.net/artifact-site/llms.txt;
}
```

Replace the example address with the configured public base. Do not redirect unrelated root
paths or copy the documents into a second location. The application image cannot claim paths
outside its compiled mount. The documents permit one-hour public caching and vary by Host and
X-Forwarded-Proto; preserve these response headers and overwrite client-supplied forwarding
headers at the gateway. Verify the actual gateway after deployment:

```sh
BASE=https://new.example.net/artifact-site
curl -fsS "$BASE/llms.txt"
curl -fsSI "$BASE/AGENTS.md"
curl -fsSL https://new.example.net/AGENTS.md
curl -fsSL https://new.example.net/llms.txt
```

### OAuth discovery routes

Standard OAuth discovery also needs four **exact path rewrites** on the new host:

| Public path | Path forwarded to the app |
| --- | --- |
| `/.well-known/oauth-authorization-server/artifact-site` | `/artifact-site/.well-known/oauth-authorization-server` |
| `/.well-known/openid-configuration/artifact-site` | `/artifact-site/.well-known/openid-configuration` |
| `/.well-known/oauth-protected-resource/artifact-site` | `/artifact-site/.well-known/oauth-protected-resource` |
| `/.well-known/oauth-protected-resource/artifact-site/mcp` | `/artifact-site/.well-known/oauth-protected-resource/mcp` |

These return JSON directly, without a 302. Forwarding the original discovery path unchanged
is insufficient: the Next app is mounted under `/artifact-site`. Reserve only these exact
routes; the app does not need the entire host root or all `/.well-known` paths.
For example, an Nginx gateway can implement one discovery mapping as:

```nginx
location = /.well-known/oauth-authorization-server/artifact-site {
    proxy_pass http://app:4300/artifact-site/.well-known/oauth-authorization-server;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $remote_addr;
}
```

Apply the same pattern to the other three mappings. For ordinary app requests, preserve the
mount, external `Host` and actual external scheme; overwrite client-supplied forwarding headers
at the trusted gateway. Keep the app port private and disable buffering/caching for streams
and auth routes. Adjust trusted-proxy handling if there is another load balancer in front.

### Cutover and acceptance

1. Back up the target deployment's Postgres database and uploaded files. When updating an
   existing component, retain its database, S3 configuration or local data volume; no data move
   is needed. If using a replacement component instead, reuse that deployment's database and
   S3 bucket, or transfer/reattach its local volume, stopping old writes during the handoff.
   A new empty local volume cannot serve existing uploads. Other independent deployments
   need no changes. Old-address redirects belong at the gateway (or a redirect-only component).
2. Register `https://new.example.net/artifact-site/api/auth/callback` with the existing IdP
   client (or append the configured `ARTIFACT_OIDC_REDIRECT_PATH`). Preserve the IdP identity
   configuration so existing accounts and permissions remain the same.
3. Deploy the matching image and gateway routes. Verify browser navigation/API paths,
   login/logout, upload/edit/download, share creation/unlock, HTML/PDF previews, agent guide,
   MCP discovery/authorization/calls/refresh and CLI configuration against the full base URL.
4. Enable the old-page and new-root redirects. Verify old deep links and query parameters,
   and that new-host unrelated paths are not captured. Update MCP/CLI clients explicitly to
   the new address and authorize again; HTTP redirects are not an OAuth migration mechanism.
5. After the transition, remove the old-host redirect and obsolete IdP callback registration.
   The new application's sessions, data and refresh grants continue working. Old links stop
   working when their redirect is removed; retain it as long as old shared links matter.

Users sign in again on the new host. Old authorization codes/access/refresh tokens are not
transferred to the new issuer, and anonymous ownership/cookies are not migrated. A path is
**not** a browser security boundary: host this app only alongside trusted applications on the
same origin; uploaded content stays in its sandbox. Changing the path requires an image rebuild;
changing only the hostname does not. There is no schema migration or extra application process.

CI tests the default root image separately from a `/artifact-site` image. The subpath acceptance
suite uses a disposable test gateway, Postgres, signed mock IdP, Chrome and a real MCP SDK client;
run it locally with `E2E_CHROME=/path/to/chrome node scripts/test-subpath.mjs artifact-site:subpath`.
The test gateway is not shipped in the runtime image. Verify the real gateway's redirects,
rewrites, TLS and IdP registration again before a production cutover.

## Default and scope sharing

Tenant managers configure **Default sharing** in tenant settings. Users configure per-tenant
**Sharing preferences**, inheriting their tenant by default or saving a personal override.
Defaults affect only subsequent creations (including API, CLI, and MCP uploads), never older
documents or new versions. Without configured defaults, existing deployment visibility behavior
is preserved. Anonymous uploads keep the existing anonymous policy. Forks retain their source
privacy ceiling; a broader default or collection rule cannot silently open a private copy.

From **My sites**, users can enable sharing for a folder or their entire collection across tenants.
Only their own eligible documents participate. These rules set each document's main-address
access; a `/c/:token` collection link is a filtered directory, not an access credential. Tenant
access always refers to the document's own tenant. Audience options are private, tenant members,
all signed-in users, and anyone; scope sharing supports viewing and signed-in commenting only.

Manual document settings take precedence, followed by folder rules, all-sites rules, personal
defaults, and tenant defaults. Enabling a scope previews its existing documents before applying
it. Moving documents into a shared folder explicitly replaces custom settings after confirmation.
Leaving or disabling a scope restores another applicable scope or the defaults effective at that
time; it does not automatically make documents private. Already-customized documents stay custom.
If a follower is unavailable (for example, taken down, deleted, in a disabled tenant, or no longer
manageable by the scope owner), stopping the scope invalidates its derived grant without editing
the document. Restoration or re-enabling the scope cannot revive that grant. An authorized manager
can use **Resume following** to apply the then-current rules.

Independent document links and direct grants are unaffected. **Stop all sharing for this document**
is a separate action that makes the main address private, revokes those links and grants, and
exits following. Ownership and necessary administrative access remain. Tenant availability and ordinary authorization checks still apply. Sharing changes take effect immediately.

The numbered migration is additive and requires no new environment settings. For browser
acceptance, run `test/sharing-defaults.e2e.test.ts` with `SHARING_E2E_URL`,
`ARTIFACT_DB_DRIVER=postgres`, and `ARTIFACT_DATABASE_URL` pointing at the same **disposable**
server/database. Set `ARTIFACT_ADMIN_EMAILS=sharing-admin@example.test` on both server and runner;
use `E2E_CHROME` to override the Chrome executable. Screenshots are written under
`output/sharing-acceptance/`.


## File packages and the archive reader

For folder and ZIP/RAR/7z/TAR/TAR.GZ/TGZ packages, the viewer checks the version manifest
for a root `index.html` or `index.htm` (case-insensitive). It also recognizes one enclosing
folder containing the entire package. Without a matching homepage it opens the file directory.
**View files** opens the directory from the homepage. This also works for existing package
versions without rewriting stored content. HTML/HTM entries render in the preview sandbox.
Legacy `folder`/`zip` API requests retain their original entry behavior.

The image includes a small resource-limited libarchive reader (`scripts/archive/reader.c`).
For local development install libarchive headers/libraries (Debian: `libarchive-dev` and
`gcc`; macOS: `brew install libarchive`), then run `sh scripts/archive/build.sh`.
`ARTIFACT_ARCHIVE_READER` optionally overrides the executable path. The runtime must be
available on every app replica. Keep libarchive security updates current when rebuilding.

`ARTIFACT_ARCHIVE_MAX_BYTES` defaults to 104,857,600 bytes (100 MiB), independently of the
inline request-body limit. Originals stream into version storage and remain available for
whole-package export by authorized collaborators. Expanded content remains limited to
300 MiB, 2,000 files, and 250 MiB per file; originals also count toward owner storage quota.

New clients opt into durable processing using `POST /api/uploads/<id>/commit?async=1`.
The response is 202 with a queued task; `GET /api/uploads/<id>` reports progress and a
completed publication result. Each app process runs one background job at a time. Database
leases coordinate replicas, reclaim interrupted jobs, and fence final publication. Transient
failures retry up to three attempts; an owner can retry a retryable failure using
`POST /api/uploads/<id>/retry`. Recovery expires six hours after the upload session starts.
Old clients without the opt-in keep the synchronous commit response.

Extraction writes validated files to a private temporary directory before remote uploads;
Object-storage latency no longer consumes the native reader's 120-second wall timeout. The reader
retains its 90-second CPU and Linux 768 MiB address-space limits. Provision temporary disk
for the original plus expanded bytes per active extraction (up to two per replica including
legacy synchronous requests). `ARTIFACT_PACKAGE_UPLOAD_CONCURRENCY` defaults to 4 (1–16).
`ARTIFACT_PACKAGE_JOB_TIMEOUT_MS` defaults to 900000; the worker checks its deadline between
processing stages and writes. Failed attempts retain the original for retry; expired sessions
reclaim partial output. Configure gateway body limits to admit 100 MiB archive PUTs and
existing large-file PUTs. New async commits do not wait for extraction or object-storage publication.

TAR supports ordinary files/directories, POSIX PAX and GNU long names; `.tgz` is an
alias of `.tar.gz`, with the original filename and bytes retained. A `./` root directory
record is ignored. Gzip streams must contain TAR, not a single compressed file or another
archive format. Gzip CRC/truncation validation is a separate bounded streaming pass before
native extraction; it uses no complete decompressed buffer. It adds decompression CPU/I/O
for gzip packages. The validation pass has a 120-second deadline and caps the TAR container
at the content limit plus `maxFiles * 2 * 4096 + 1 MiB` for headers/padding; native extraction
then applies the file/count/content limits and its own timeout. Excessive metadata/padding
is rejected even when payload files are small. `.tar.bz2`, `.tar.xz` and standalone `.gz`
are not supported.

File packages retain ordinary hidden paths, `.git` and `node_modules`, including CLI directory
uploads to package-capable servers. These are stored bytes: the server does not execute Git
hooks, install dependencies or load uploaded modules. An explicit package storage mode is
selected from upload-session/version metadata for Local and S3 storage, previews, exports,
source reads and version copies. Default website storage and legacy CLI behavior remain unchanged.
`.artifact-package` is reserved for platform data. Traversal, absolute/control-character paths,
links/special entries, file/directory collisions and resource-limit violations are still rejected.
Package previews remain manifest-gated, resource-type restricted and sandboxed; preserving a
file does not grant individual download permission. Large dependency trees can still exceed
configured file-count or size limits; they are not silently filtered to evade those limits.

Encrypted, ZIP64, split-volume and special-file archives are unsupported. The decoder may reject
unsupported compression variants; the failed draft is never published. Original downloads
require `site.source.export`; ordinary readers cannot download the package. Source ZIP exports
remain compatible, exclude generated system files, and preserve empty directory entries.
Browser folder uploads remove the selected wrapper directory and filter known OS metadata;
archive-internal directories are retained. Browser folder pickers may omit empty directories; drag-directory enumeration or an archive
is required to preserve those entries. Archived originals retain filtered OS metadata unchanged.

Run native-format acceptance with:

```bash
sh scripts/archive/build.sh
ARCHIVE_INTEGRATION=1 npx vitest run test/package-archive.integration.test.ts test/publish-client-recovery.test.ts
```

Package HTML and CSS references resolve within their version's preview namespace. Relative
JavaScript module imports use the module URL as usual. Application code that constructs
absolute platform-root URLs (for example `fetch("/data.json")` or dynamic imports) must
use package-relative URLs; the uploader does not rewrite JavaScript programs.

### Resumable archive transfers

Servers advertise `archiveChunks: 1` and `archiveChunkBytes` in `/api/auth/me`.
Current browsers and CLI send original archives through sequential binary PUTs to
`/api/uploads/:versionId/chunks?index=N&final=0|1` (at most 4 MiB each).
MCP retains its 256 KiB decoded-message limit. Identical retries are safe; status returns
accepted chunk byte counts and SHA-256 receipts. A final chunk seals the archive;
commit queues assembly and extraction on the existing durable package worker.

No new environment variables or migrations are required. Keep the existing archive,
expanded-size, file-count and worker limits. The reverse proxy must allow requests of
at least 4 MiB. Older clients can still PUT a complete original through the existing
file endpoint, and newer clients fall back when a server does not advertise chunks.
Temporary parts expire with their upload session and are removed after publication or
cancellation. Budget temporary storage for both parts and the assembled original.

### Diagnosing slow archive chunks

Each HTTP `PUT /api/uploads/:versionId/chunks` emits one `[upload-timing]` JSON
record, including failures. No setting is required. Match its `requestId` to the
response's `X-Upload-Request-Id`; `versionId`, `index`, UTC `startedAt`, and an
optional validated `cfRay` associate it with the upload and gateway logs. Logs do
not contain credentials, SQL parameters, object keys or file contents.

The response also includes `Server-Timing`, visible in browser network timings:

| Metric | Meaning |
| --- | --- |
| `app` / log `totalMs` | Application handler elapsed time, until the response is constructed |
| `auth` | Initial session and ownership lookup |
| `body` | Reading and assembling the bounded request body, including waiting for bytes |
| `receive` | Remaining permission checks, upload lease, object write and durable receipt |
| `db` | Cumulative metadata-store calls, including pool/lock waits; nested calls counted once |
| `db_pool`, `db_query` | PostgreSQL RBAC-query pool wait and query durations, a subset of `db` |
| `cos` | S3-compatible/COS PutObject duration, including SDK retries |
| `cos_retry_delay` | SDK-reported retry delay; log `calls.cos_attempts` records attempts |

Stages overlap: `db` and `cos` can occur inside `auth`/`receive`. Do not add all
metrics to calculate total time. Concurrent operations can also make cumulative
measurements exceed wall time. Missing metrics mean the stage was not reached
(or no COS/PostgreSQL operation of that type occurred).

Compare browser total time with `app`: a large difference warrants checking the
client-to-gateway path, proxy buffering/queues and response delivery. A large
`body` can indicate slow incoming transfer. A large `db` suggests metadata access
or lock waits; a large `cos` suggests the app-to-bucket path or SDK retries.
Application code cannot measure time spent before the request reaches it and
cannot distinguish client network time from gateway time by subtraction alone.
For Nginx, correlate access-log `$request_time`, `$upstream_response_time` and
`$upstream_http_x_upload_request_id`; for Cloudflare, correlate the `CF-Ray` value.
Do not disable authentication or expose storage credentials to run comparisons.

### Direct downloads

The web download dialog requests a five-minute S3/COS signed URL for whole-version downloads,
after the same source-export permission and version checks. The browser downloads directly
from the private bucket; no public bucket or CORS setting is needed. The configured S3 endpoint
must be reachable by the user's browser. Links are not persisted or logged, and issuance is
non-cacheable. Anyone holding an issued link can use it until expiry, even if access is revoked
in the meantime; subsequent link requests always recheck permissions. Administrative issuance
retains the source-export audit event (it does not prove transfer completion).

Retained archives use their original object. HTML sites, folders, documents and other artifacts
keep their existing ZIP format: the first download builds a ZIP in the private `downloads/`
namespace; subsequent downloads reuse that immutable version cache and issue a fresh URL.
This cache uses additional object storage and is removed with its version/site; orphan scans
include it. Bucket credentials must allow read/write/delete and listing for `downloads/` as
well as `sites/`; bucket-wide policies need no change. It is never part of preview, source
listings or version copies. Local storage retains the existing file-response fallback. Existing
API clients still receive bytes from `/download`; `?delivery=direct` opts into a JSON URL response
when available, otherwise the usual file response. Signed downloads use an isolated, sandboxed
download context: they never navigate the editor/preview or trigger its unsaved-change guard.
Storage error documents are contained there and show a retry message in the dialog. Once the
attachment starts, transfer progress/errors belong to the browser downloads UI; clicking
Download again obtains a fresh URL.
