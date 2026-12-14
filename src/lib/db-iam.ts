// Amazon RDS IAM database authentication.
//
// With ARTIFACT_DATABASE_AUTH=rds-iam the database password is not stored anywhere: for every new
// connection the server signs a short-lived IAM authentication token locally (no network call) and
// sends it as the password. This module holds the rules that decide whether a connection URL can
// carry such a token, which AWS region it is signed for, and the token source itself. It imports
// the AWS SDK lazily so deployments that use a password never load it.

import { config } from "@/lib/config";

/** What `describeDatabaseAuth` found: password in the URL (the default) or an RDS IAM token. */
export type DatabaseAuth =
  | { kind: "password" }
  | { kind: "rds-iam"; hostname: string; port: number; username: string; region: string };

export type DatabaseAuthResult =
  | { ok: true; auth: DatabaseAuth }
  | { ok: false; error: string };

/** Query parameters that would make the connection go somewhere other than the host the token is signed for. */
const OVERRIDING_PARAMETERS = ["host", "port", "user", "password"] as const;

const REGION = /^[a-z]{2}(?:-[a-z]+){1,2}-[0-9]{1,2}$/;

/**
 * The AWS region an Amazon RDS endpoint host names, or null when the host is not such an endpoint.
 * Instance, Aurora cluster/reader and RDS Proxy endpoints put the region before `rds.amazonaws.com`;
 * the China partition writes `rds.<region>.amazonaws.com.cn`. A custom DNS name (a CNAME) cannot be
 * parsed and returns null.
 */
export function regionFromRdsHostname(hostname: string): string | null {
  const host = hostname.toLowerCase();
  const match = /\.([a-z]{2}(?:-[a-z]+){1,2}-[0-9]{1,2})\.rds\.amazonaws\.com(?:\.cn)?$/.exec(host)
    ?? /\.rds\.([a-z]{2}(?:-[a-z]+){1,2}-[0-9]{1,2})\.amazonaws\.com\.cn$/.exec(host);
  return match?.[1] ?? null;
}

/**
 * Decide how this process authenticates to Postgres, from ARTIFACT_DATABASE_AUTH, the connection
 * URL and the caller's AWS region. Pure: it reads only its arguments, so it can run at boot and in
 * tests. An `rds-iam` configuration that could send a token without TLS, or sign it for a different
 * host or user than the one connected to, is refused here rather than at the first connection.
 */
export function describeDatabaseAuth(input: {
  mode: string;
  databaseUrl: string;
  awsRegion?: string | undefined;
  awsDefaultRegion?: string | undefined;
  /** Refuse a URL that does not request TLS. Only the live test's plain-text Postgres turns this off. */
  requireTls?: boolean | undefined;
}): DatabaseAuthResult {
  const mode = input.mode.trim() || "password";
  if (mode === "password") return { ok: true, auth: { kind: "password" } };
  if (mode !== "rds-iam") {
    return { ok: false, error: `ARTIFACT_DATABASE_AUTH=${mode} is not recognised; valid values are password or rds-iam.` };
  }

  let url: URL;
  try { url = new URL(input.databaseUrl); } catch {
    return { ok: false, error: "ARTIFACT_DATABASE_AUTH=rds-iam needs ARTIFACT_DATABASE_URL to be a valid postgres:// URL." };
  }
  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    return { ok: false, error: "ARTIFACT_DATABASE_URL must use postgres:// or postgresql://." };
  }
  if (url.password !== "") {
    return { ok: false, error: "ARTIFACT_DATABASE_URL must not contain a password with ARTIFACT_DATABASE_AUTH=rds-iam; the password is an IAM token." };
  }
  const username = decodeURIComponent(url.username);
  if (!url.hostname || !username) {
    return { ok: false, error: "ARTIFACT_DATABASE_URL must name the host and the database user with ARTIFACT_DATABASE_AUTH=rds-iam." };
  }
  const overriding = OVERRIDING_PARAMETERS.filter((name) => url.searchParams.has(name));
  if (overriding.length) {
    return { ok: false, error: `ARTIFACT_DATABASE_URL must not set ${overriding.join(", ")} as a query parameter with ARTIFACT_DATABASE_AUTH=rds-iam.` };
  }
  const sslmode = url.searchParams.get("sslmode");
  if (input.requireTls !== false && sslmode !== "require" && sslmode !== "verify-ca" && sslmode !== "verify-full") {
    return { ok: false, error: "ARTIFACT_DATABASE_URL must set sslmode=verify-full (or require or verify-ca) with ARTIFACT_DATABASE_AUTH=rds-iam; IAM tokens are never sent without TLS." };
  }

  // An RDS host names its region exactly; otherwise the caller's AWS region setting does.
  let region = regionFromRdsHostname(url.hostname);
  if (!region) {
    const ambient = (input.awsRegion || input.awsDefaultRegion || "").trim();
    if (!ambient) {
      return { ok: false, error: "The database host does not name an AWS region, so AWS_REGION (or AWS_DEFAULT_REGION) must be set to the region of the RDS instance." };
    }
    if (!REGION.test(ambient)) {
      return { ok: false, error: `AWS_REGION (or AWS_DEFAULT_REGION) is "${ambient}", which is not an AWS region.` };
    }
    region = ambient;
  }
  return { ok: true, auth: { kind: "rds-iam", hostname: url.hostname, port: url.port ? Number(url.port) : 5432, username, region } };
}

/** `describeDatabaseAuth` applied to this process's settings. */
export function resolveDatabaseAuth(options: { requireTls?: boolean } = {}): DatabaseAuthResult {
  return describeDatabaseAuth({
    requireTls: options.requireTls,
    mode: config.databaseAuth,
    databaseUrl: config.databaseUrl,
    awsRegion: config.awsRegion.region,
    awsDefaultRegion: config.awsRegion.defaultRegion,
  });
}

/**
 * The password function for `pg`: it runs for every new connection and returns a freshly signed IAM
 * token. Signing is local and uses the AWS default credential chain (EKS Pod Identity, IRSA, an ECS
 * task role, an instance profile or environment credentials); that chain caches and renews its own
 * credentials. A failure rejects the connection attempt, so a process without usable AWS credentials
 * fails at startup instead of serving. `generateToken` exists for tests.
 */
export function rdsIamPassword(
  auth: Extract<DatabaseAuth, { kind: "rds-iam" }>,
  generateToken?: () => Promise<string>,
): () => Promise<string> {
  let signer: Promise<{ getAuthToken(): Promise<string> }> | undefined;
  return async () => {
    if (generateToken) return generateToken();
    signer ??= import("@aws-sdk/rds-signer").then(({ Signer }) => new Signer({
      hostname: auth.hostname, port: auth.port, region: auth.region, username: auth.username,
    }));
    return (await signer).getAuthToken();
  };
}
