// Amazon RDS IAM database authentication: which connection URLs may carry a token, which region it
// is signed for, and the token itself. The live proof against a real Postgres is
// db-rds-iam.integration.test.ts; nothing here needs a service.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { describeDatabaseAuth, pgConnectionConfig, rdsIamPassword, regionFromRdsHostname, setDatabaseAuthOptionsForTests } from "@/lib/db-iam";

const RDS_URL = "postgres://artifact_app@mydb.abc123.us-east-1.rds.amazonaws.com:5432/artifact_hub?sslmode=verify-full";

function auth(overrides: Partial<Parameters<typeof describeDatabaseAuth>[0]> = {}) {
  return describeDatabaseAuth({ mode: "rds-iam", databaseUrl: RDS_URL, ...overrides });
}

describe("regionFromRdsHostname", () => {
  it.each([
    ["mydb.abc123.us-east-1.rds.amazonaws.com", "us-east-1"],
    ["MYDB.ABC123.US-EAST-1.RDS.AMAZONAWS.COM", "us-east-1"],
    ["cluster-abc.cluster-def456.eu-west-2.rds.amazonaws.com", "eu-west-2"],
    ["cluster-ro-abc.cluster-def456.ap-southeast-2.rds.amazonaws.com", "ap-southeast-2"],
    ["myproxy.proxy-abc123.us-west-2.rds.amazonaws.com", "us-west-2"],
    ["mydb.abc123.us-gov-west-1.rds.amazonaws.com", "us-gov-west-1"],
    ["mydb.abc123.rds.cn-north-1.amazonaws.com.cn", "cn-north-1"],
    ["db.internal.example", null],
    ["rds.amazonaws.com", null],
    ["us-east-1.rds.amazonaws.com", null],
    ["mydb.abc123.us-east-1.rds.amazonaws.com.evil.example", null],
    ["mydb.abc123.not-a-region.rds.amazonaws.com", null],
    ["localhost", null],
  ])("%s -> %s", (host, region) => {
    expect(regionFromRdsHostname(host)).toBe(region);
  });
});

describe("describeDatabaseAuth", () => {
  it("is password authentication by default, whatever the URL says", () => {
    expect(describeDatabaseAuth({ mode: "", databaseUrl: "postgres://u:p@h/d" })).toEqual({ ok: true, auth: { kind: "password" } });
    expect(describeDatabaseAuth({ mode: "password", databaseUrl: "postgres://u:p@h/d" })).toEqual({ ok: true, auth: { kind: "password" } });
  });

  it("takes the user, host, port and region from a password-free RDS URL", () => {
    expect(auth()).toEqual({
      ok: true,
      auth: { kind: "rds-iam", hostname: "mydb.abc123.us-east-1.rds.amazonaws.com", port: 5432, username: "artifact_app", region: "us-east-1" },
    });
  });

  it("reads an empty password (postgres://user:@host) as no password, which scripts/deploy/doctor.sh agrees with", () => {
    expect(auth({ databaseUrl: "postgres://artifact_app:@mydb.abc123.us-east-1.rds.amazonaws.com/d?sslmode=verify-full" })).toMatchObject({ ok: true, auth: { username: "artifact_app" } });
  });

  it("keeps a non-default port and decodes a percent-encoded user", () => {
    const result = auth({ databaseUrl: "postgres://app%40corp@mydb.abc123.eu-west-1.rds.amazonaws.com:6543/d?sslmode=require" });
    expect(result).toMatchObject({ ok: true, auth: { port: 6543, username: "app@corp", region: "eu-west-1" } });
  });

  it("lets the RDS host name its region over the process's own AWS region", () => {
    expect(auth({ awsRegion: "ap-south-1", awsDefaultRegion: "eu-west-1" })).toMatchObject({ ok: true, auth: { region: "us-east-1" } });
  });

  it("uses AWS_REGION, then AWS_DEFAULT_REGION, for a custom DNS name", () => {
    const databaseUrl = "postgres://artifact_app@db.internal.example/d?sslmode=verify-full";
    expect(auth({ databaseUrl, awsRegion: "eu-central-1" })).toMatchObject({ ok: true, auth: { region: "eu-central-1" } });
    expect(auth({ databaseUrl, awsDefaultRegion: "us-west-2" })).toMatchObject({ ok: true, auth: { region: "us-west-2" } });
    expect(auth({ databaseUrl, awsRegion: "eu-central-1", awsDefaultRegion: "us-west-2" })).toMatchObject({ ok: true, auth: { region: "eu-central-1" } });
  });

  it.each([
    ["a custom host with no AWS region set", { databaseUrl: "postgres://a@db.internal.example/d?sslmode=verify-full" }, /AWS_REGION/],
    ["an AWS region that is not one", { databaseUrl: "postgres://a@db.internal.example/d?sslmode=verify-full", awsRegion: "us east 1" }, /not an AWS region/],
    ["an unknown mode", { mode: "kerberos" }, /not recognised/],
    ["a URL that is not a URL", { databaseUrl: "not a url" }, /valid postgres/],
    ["a URL with another scheme", { databaseUrl: "mysql://a@mydb.abc123.us-east-1.rds.amazonaws.com/d?sslmode=require" }, /postgres:\/\//],
    ["a password in the URL", { databaseUrl: "postgres://a:hunter2@mydb.abc123.us-east-1.rds.amazonaws.com/d?sslmode=verify-full" }, /must not contain a password/],
    ["no user", { databaseUrl: "postgres://mydb.abc123.us-east-1.rds.amazonaws.com/d?sslmode=verify-full" }, /database user/],
    ["no sslmode", { databaseUrl: "postgres://a@mydb.abc123.us-east-1.rds.amazonaws.com/d" }, /sslmode=verify-full/],
    ["sslmode=disable", { databaseUrl: "postgres://a@mydb.abc123.us-east-1.rds.amazonaws.com/d?sslmode=disable" }, /never sent without TLS/],
    ["sslmode=prefer", { databaseUrl: "postgres://a@mydb.abc123.us-east-1.rds.amazonaws.com/d?sslmode=prefer" }, /never sent without TLS/],
    ["a host parameter", { databaseUrl: `${RDS_URL}&host=other.example` }, /host as a query parameter/],
    ["a user parameter", { databaseUrl: `${RDS_URL}&user=postgres` }, /user as a query parameter/],
    ["a port parameter", { databaseUrl: `${RDS_URL}&port=6543` }, /port as a query parameter/],
    ["a password parameter", { databaseUrl: `${RDS_URL}&password=hunter2` }, /password as a query parameter/],
    ["uselibpqcompat, which turns certificate verification off", { databaseUrl: `${RDS_URL}&uselibpqcompat=true` }, /must not set uselibpqcompat/],
    ["uselibpqcompat even with sslmode=require", { databaseUrl: "postgres://a@mydb.abc123.us-east-1.rds.amazonaws.com/d?sslmode=require&uselibpqcompat=true" }, /must not set uselibpqcompat/],
  ] as const)("refuses %s", (_name, overrides, message) => {
    const result = auth(overrides);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(message);
      expect(result.error).not.toContain("hunter2");
    }
  });

  it("skips only the TLS rule when asked, for the plain-text Postgres of the live test", () => {
    const databaseUrl = "postgres://a@127.0.0.1:5432/d";
    expect(auth({ databaseUrl, awsRegion: "us-east-1" }).ok).toBe(false);
    expect(auth({ databaseUrl, awsRegion: "us-east-1", requireTls: false })).toMatchObject({ ok: true });
    expect(auth({ databaseUrl: "postgres://a:hunter2@127.0.0.1/d", awsRegion: "us-east-1", requireTls: false }).ok).toBe(false);
  });
});

describe("rdsIamPassword", () => {
  const saved: Record<string, string | undefined> = {};
  const KEYS = ["AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_SESSION_TOKEN", "AWS_PROFILE", "AWS_DEFAULT_PROFILE", "AWS_CONFIG_FILE", "AWS_SHARED_CREDENTIALS_FILE"];
  beforeEach(() => { for (const k of KEYS) { saved[k] = process.env[k]; delete process.env[k]; } });
  afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; } });

  const target = { kind: "rds-iam", hostname: "mydb.abc123.us-east-1.rds.amazonaws.com", port: 5432, username: "artifact_app", region: "us-east-1" } as const;

  it("signs a 15 minute token for the configured host, port, user and region, locally", async () => {
    process.env.AWS_ACCESS_KEY_ID = "AKIDEXAMPLETESTONLY";
    process.env.AWS_SECRET_ACCESS_KEY = "test-only-secret-access-key";
    const token = await rdsIamPassword(target)();
    const url = new URL(`https://${token}`);
    expect(url.host).toBe("mydb.abc123.us-east-1.rds.amazonaws.com:5432");
    expect(url.searchParams.get("Action")).toBe("connect");
    expect(url.searchParams.get("DBUser")).toBe("artifact_app");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("900");
    expect(url.searchParams.get("X-Amz-Credential")).toMatch(/^AKIDEXAMPLETESTONLY\/\d{8}\/us-east-1\/rds-db\/aws4_request$/);
    expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[0-9a-f]{64}$/);
    expect(token).not.toContain("test-only-secret-access-key");
  });

  it("signs with temporary credentials, as Pod Identity and IRSA provide, and carries their session token", async () => {
    process.env.AWS_ACCESS_KEY_ID = "ASIATEMPORARYTESTONLY";
    process.env.AWS_SECRET_ACCESS_KEY = "test-only-secret-access-key";
    process.env.AWS_SESSION_TOKEN = "test-only-session-token";
    const url = new URL(`https://${await rdsIamPassword(target)()}`);
    expect(url.searchParams.get("X-Amz-Security-Token")).toBe("test-only-session-token");
  });

  it("signs a fresh token for every connection", async () => {
    process.env.AWS_ACCESS_KEY_ID = "AKIDEXAMPLETESTONLY";
    process.env.AWS_SECRET_ACCESS_KEY = "test-only-secret-access-key";
    const password = rdsIamPassword(target);
    expect(new URL(`https://${await password()}`).searchParams.get("X-Amz-Signature")).toMatch(/^[0-9a-f]{64}$/);
    expect(await password()).toMatch(/^mydb\./);
  });

  it("calls the injected generator instead of the AWS signer", async () => {
    let calls = 0;
    const password = rdsIamPassword(target, async () => `token-${++calls}`);
    expect(await password()).toBe("token-1");
    expect(await password()).toBe("token-2");
  });
});

describe("pgConnectionConfig", () => {
  const KEYS = ["ARTIFACT_DATABASE_URL", "ARTIFACT_DATABASE_AUTH", "AWS_REGION", "AWS_DEFAULT_REGION"];
  const saved: Record<string, string | undefined> = {};
  beforeEach(() => { for (const k of KEYS) { saved[k] = process.env[k]; delete process.env[k]; } setDatabaseAuthOptionsForTests({}); });
  afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; } setDatabaseAuthOptionsForTests({}); });

  it("passes a password URL through as a connection string, unchanged", () => {
    process.env.ARTIFACT_DATABASE_URL = "postgres://u:p@db:5432/x?sslmode=disable";
    expect(pgConnectionConfig()).toEqual({ connectionString: "postgres://u:p@db:5432/x?sslmode=disable" });
  });

  it("hands an rds-iam URL over as fields plus a password function, never as a connection string", async () => {
    process.env.ARTIFACT_DATABASE_AUTH = "rds-iam";
    process.env.ARTIFACT_DATABASE_URL = RDS_URL;
    setDatabaseAuthOptionsForTests({ rdsIamToken: async () => "signed-token" });
    const cfg = pgConnectionConfig();
    // A connectionString here would let its empty password override the password function in pg.
    expect(cfg).not.toHaveProperty("connectionString");
    expect(cfg).toMatchObject({ host: "mydb.abc123.us-east-1.rds.amazonaws.com", port: 5432, user: "artifact_app", database: "artifact_hub", ssl: {} });
    expect(typeof cfg.password).toBe("function");
    expect(await (cfg.password as () => Promise<string>)()).toBe("signed-token");
  });

  it("throws the same message boot reports when the settings are invalid", () => {
    process.env.ARTIFACT_DATABASE_AUTH = "rds-iam";
    process.env.ARTIFACT_DATABASE_URL = "postgres://a:hunter2@mydb.abc123.us-east-1.rds.amazonaws.com/d?sslmode=verify-full";
    expect(() => pgConnectionConfig()).toThrow(/must not contain a password/);
  });
});
