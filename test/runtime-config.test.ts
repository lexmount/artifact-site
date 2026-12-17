// Backend selection rules and the boot check that enforces them.
//
// Postgres is the only production metadata store; sqlite exists for this suite alone. Storage
// follows the credentials unless an explicit driver says otherwise. These tests pin both rules
// from outside the test runner's point of view by clearing VITEST for the duration of a case —
// config reads env lazily, so that is enough to see what production would see.
import { afterEach, describe, expect, it } from "vitest";
import { config } from "@/lib/config";
import { closeDbForTests, getSite } from "@/lib/db";
import { describeRuntime, redactDatabaseUrl } from "@/lib/runtime";

const KEYS = [
  "VITEST", "ARTIFACT_DB_DRIVER", "ARTIFACT_DATABASE_URL", "ARTIFACT_STORAGE_DRIVER",
  "ARTIFACT_S3_BUCKET", "ARTIFACT_S3_ENDPOINT", "ARTIFACT_S3_REGION", "ARTIFACT_S3_ACCESS_KEY_ID", "ARTIFACT_S3_SECRET_ACCESS_KEY",
  "ARTIFACT_DATABASE_AUTH", "AWS_REGION", "AWS_DEFAULT_REGION",
  "ARTIFACT_PUBLIC_URL", "ARTIFACT_CREATE_POLICY", "ARTIFACT_OIDC_ISSUER", "ARTIFACT_OIDC_CLIENT_ID",
  "ARTIFACT_OIDC_CLIENT_SECRET", "PUBLISH_API_TOKEN",
] as const;
const saved: Record<string, string | undefined> = {};
for (const k of KEYS) saved[k] = process.env[k];

function production(env: Record<string, string>): void {
  for (const k of KEYS) delete process.env[k];
  Object.assign(process.env, env);
}

afterEach(async () => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
  await closeDbForTests();
});

describe("metadata driver", () => {
  it("uses the sqlite that test/setup.ts asks for, and postgres when nothing is set", () => {
    expect(process.env.VITEST).toBeTruthy();
    expect(process.env.ARTIFACT_DB_DRIVER).toBe("sqlite"); // set by test/setup.ts, not inferred
    expect(config.dbDriver).toBe("sqlite");
    production({});
    expect(config.dbDriver).toBe("postgres");
    expect(config.sqliteAllowed).toBe(false);
  });

  it("honours an explicit ARTIFACT_DB_DRIVER=postgres under vitest (the live integration test relies on it)", () => {
    process.env.ARTIFACT_DB_DRIVER = "postgres";
    expect(config.dbDriver).toBe("postgres");
  });

  it("refuses sqlite outside the test runner at the store boundary", async () => {
    await closeDbForTests();
    production({ ARTIFACT_DB_DRIVER: "sqlite" });
    await expect(getSite("nope")).rejects.toThrow(/test runner only/);
  });

  it("boot check: sqlite outside the test runner is a fatal error, postgres without a URL is a fatal error", () => {
    production({ ARTIFACT_DB_DRIVER: "sqlite" });
    expect(describeRuntime().errors.join("\n")).toMatch(/test runner only/);
    production({});
    expect(describeRuntime().errors.join("\n")).toMatch(/ARTIFACT_DATABASE_URL is empty/);
    production({ ARTIFACT_DATABASE_URL: "postgres://u:p@db:5432/x" });
    expect(describeRuntime().errors).toEqual([]);
  });
});

describe("storage driver", () => {
  it("follows the bucket in production, stays local under the test runner", () => {
    process.env.ARTIFACT_S3_BUCKET = "some-bucket";
    expect(config.storageDriver).toBe("local");
    production({ ARTIFACT_S3_BUCKET: "some-bucket" });
    expect(config.storageDriver).toBe("s3");
    production({});
    expect(config.storageDriver).toBe("local");
  });

  it("an explicit driver beats the inference", () => {
    production({ ARTIFACT_S3_BUCKET: "some-bucket", ARTIFACT_STORAGE_DRIVER: "local" });
    expect(config.storageDriver).toBe("local");
    const report = describeRuntime();
    expect(report.warnings.join("\n")).toMatch(/files will not go to the bucket/);
  });

  it("boot check: incomplete S3 settings are fatal, not a first-upload surprise", () => {
    const base = { ARTIFACT_DATABASE_URL: "postgres://u:p@db:5432/x", ARTIFACT_S3_BUCKET: "b" };
    // A bucket alone is AWS S3 with the default credential chain, which needs a region.
    production(base);
    expect(describeRuntime().errors.join("\n")).toMatch(/ARTIFACT_S3_REGION is required/);
    // A half-set key pair is refused rather than silently falling back to the chain.
    production({ ...base, ARTIFACT_S3_ENDPOINT: "https://cos.example", ARTIFACT_S3_ACCESS_KEY_ID: "k" });
    expect(describeRuntime().errors.join("\n")).toMatch(/must be set together/);
    production({ ...base, ARTIFACT_STORAGE_DRIVER: "s3", ARTIFACT_S3_BUCKET: "" });
    expect(describeRuntime().errors.join("\n")).toMatch(/ARTIFACT_S3_BUCKET is missing/);
    production({ ...base, ARTIFACT_S3_ENDPOINT: "https://cos.example", ARTIFACT_S3_ACCESS_KEY_ID: "k", ARTIFACT_S3_SECRET_ACCESS_KEY: "s" });
    expect(describeRuntime().errors).toEqual([]);
    expect(describeRuntime().lines.join("\n")).toMatch(/files: s3 bucket b at https:\/\/cos.example.*ARTIFACT_S3_ACCESS_KEY_ID/);
  });

  it("boot check: a custom endpoint with no keys warns, since that is right on AWS and wrong for MinIO/COS", () => {
    const base = { ARTIFACT_DATABASE_URL: "postgres://u:p@db:5432/x", ARTIFACT_S3_BUCKET: "b" };
    production({ ...base, ARTIFACT_S3_ENDPOINT: "https://minio.example" });
    const bare = describeRuntime();
    expect(bare.errors).toEqual([]);
    expect(bare.warnings.join("\n")).toMatch(/ARTIFACT_S3_ENDPOINT is set but both ARTIFACT_S3_ACCESS_KEY_ID and ARTIFACT_S3_SECRET_ACCESS_KEY are empty/);
    production({ ...base, ARTIFACT_S3_ENDPOINT: "https://minio.example", ARTIFACT_S3_ACCESS_KEY_ID: "k", ARTIFACT_S3_SECRET_ACCESS_KEY: "s" });
    expect(describeRuntime().warnings.join("\n")).not.toMatch(/ARTIFACT_S3_ENDPOINT is set but/);
    production({ ...base, ARTIFACT_S3_REGION: "eu-west-1" }); // AWS S3 itself: no endpoint, no keys, nothing to warn about
    expect(describeRuntime().warnings.join("\n")).not.toMatch(/ARTIFACT_S3_ENDPOINT is set but/);
  });

  it("boot check: AWS S3 with an IAM identity needs a bucket and a region, and no keys", () => {
    production({ ARTIFACT_DATABASE_URL: "postgres://u:p@db:5432/x", ARTIFACT_S3_BUCKET: "b", ARTIFACT_S3_REGION: "eu-west-1" });
    const report = describeRuntime();
    expect(report.errors).toEqual([]);
    expect(report.lines.join("\n")).toMatch(/files: s3 bucket b at the AWS S3 endpoint \(region eu-west-1\), credentials from the AWS default credential chain/);
  });
});

describe("database authentication", () => {
  const RDS = "postgres://artifact_app@mydb.abc123.us-east-1.rds.amazonaws.com:5432/artifact_hub?sslmode=verify-full";

  it("password authentication is the default and reports no IAM", () => {
    production({ ARTIFACT_DATABASE_URL: "postgres://u:p@db:5432/x" });
    const report = describeRuntime();
    expect(report.errors).toEqual([]);
    expect(report.lines.join("\n")).not.toMatch(/IAM/);
  });

  it("rds-iam with a password-free RDS URL is valid and reports its region without printing a secret", () => {
    production({ ARTIFACT_DATABASE_URL: RDS, ARTIFACT_DATABASE_AUTH: "rds-iam" });
    const report = describeRuntime();
    expect(report.errors).toEqual([]);
    expect(report.lines.join("\n")).toMatch(/RDS IAM authentication, region us-east-1/);
  });

  it("rds-iam misconfiguration is fatal at boot, before the first connection", () => {
    production({ ARTIFACT_DATABASE_URL: "postgres://u:hunter2@mydb.abc123.us-east-1.rds.amazonaws.com/x?sslmode=verify-full", ARTIFACT_DATABASE_AUTH: "rds-iam" });
    const withPassword = describeRuntime().errors.join("\n");
    expect(withPassword).toMatch(/must not contain a password/);
    expect(withPassword).not.toContain("hunter2");
    production({ ARTIFACT_DATABASE_URL: "postgres://u@db.internal.example/x?sslmode=verify-full", ARTIFACT_DATABASE_AUTH: "rds-iam" });
    expect(describeRuntime().errors.join("\n")).toMatch(/AWS_REGION/);
    production({ ARTIFACT_DATABASE_URL: "postgres://u@db.internal.example/x?sslmode=verify-full", ARTIFACT_DATABASE_AUTH: "rds-iam", AWS_REGION: "eu-west-1" });
    expect(describeRuntime().errors).toEqual([]);
    production({ ARTIFACT_DATABASE_URL: RDS, ARTIFACT_DATABASE_AUTH: "kerberos" });
    expect(describeRuntime().errors.join("\n")).toMatch(/not recognised/);
  });
});

describe("boot report", () => {
  it("never prints the database password", () => {
    expect(redactDatabaseUrl("postgres://artifact_hub:s3cr3t@db:5432/artifact_hub?sslmode=disable"))
      .toBe("postgres://artifact_hub:***@db:5432/artifact_hub?sslmode=disable");
    expect(redactDatabaseUrl("not a url")).toBe("<unparseable>");
    production({ ARTIFACT_DATABASE_URL: "postgres://artifact_hub:s3cr3t@db:5432/artifact_hub" });
    expect(describeRuntime().lines.join("\n")).not.toContain("s3cr3t");
  });

  it("login policy without an IdP is fatal; open policy on a public address is a warning", () => {
    production({ ARTIFACT_DATABASE_URL: "postgres://u:p@db:5432/x", ARTIFACT_CREATE_POLICY: "login" });
    expect(describeRuntime().errors.join("\n")).toMatch(/all three OIDC settings/);
    production({ ARTIFACT_DATABASE_URL: "postgres://u:p@db:5432/x", ARTIFACT_PUBLIC_URL: "https://hub.example.com" });
    const report = describeRuntime();
    expect(report.errors).toEqual([]);
    expect(report.warnings.join("\n")).toMatch(/anyone who can reach the service can upload/);
  });
});
