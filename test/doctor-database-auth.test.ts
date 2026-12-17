// scripts/deploy/doctor.sh and src/lib/db-iam.ts both decide whether a URL can carry an RDS IAM token,
// and are meant to agree: a URL that boots must not be reported as broken, and the other way round. This
// runs the doctor's own rds-iam block over a table of URLs next to describeDatabaseAuth and compares.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { describeDatabaseAuth } from "@/lib/db-iam";

const doctor = readFileSync(path.join(process.cwd(), "scripts/deploy/doctor.sh"), "utf8");
const block = /^# Amazon RDS IAM authentication[\s\S]*?^esac$/m.exec(doctor)?.[0] ?? "";

/** Run the doctor's rds-iam block for one URL and report whether it found an error. */
function doctorAccepts(databaseUrl: string, awsRegion = ""): boolean {
  const script = [
    "bundled_postgres() { [ -z \"${ARTIFACT_DATABASE_URL:-}\" ]; }",
    "ERRORS=0; err() { ERRORS=$((ERRORS+1)); }; ok() { :; }",
    block,
    "exit $ERRORS",
  ].join("\n");
  const result = spawnSync("bash", ["-c", script], {
    env: { NODE_ENV: "test", PATH: process.env.PATH ?? "", ARTIFACT_DATABASE_AUTH: "rds-iam", ARTIFACT_DATABASE_URL: databaseUrl, AWS_REGION: awsRegion },
    encoding: "utf8",
  });
  return result.status === 0;
}

const HOST = "mydb.abc123.us-east-1.rds.amazonaws.com";
const CASES: [string, string, string?][] = [
  ["a valid RDS URL", `postgres://artifact_app@${HOST}:5432/d?sslmode=verify-full`],
  ["sslmode=require", `postgres://artifact_app@${HOST}/d?sslmode=require`],
  ["sslmode=verify-ca", `postgres://artifact_app@${HOST}/d?sslmode=verify-ca`],
  ["postgresql:// scheme", `postgresql://artifact_app@${HOST}/d?sslmode=verify-full`],
  ["an empty password (user:@host)", `postgres://artifact_app:@${HOST}/d?sslmode=verify-full`],
  ["a password", `postgres://artifact_app:hunter2@${HOST}/d?sslmode=verify-full`],
  ["no user", `postgres://${HOST}/d?sslmode=verify-full`],
  ["no sslmode", `postgres://artifact_app@${HOST}/d`],
  ["sslmode=disable", `postgres://artifact_app@${HOST}/d?sslmode=disable`],
  ["sslmode=prefer", `postgres://artifact_app@${HOST}/d?sslmode=prefer`],
  ["a host parameter", `postgres://artifact_app@${HOST}/d?sslmode=verify-full&host=other.example`],
  ["a user parameter", `postgres://artifact_app@${HOST}/d?sslmode=verify-full&user=postgres`],
  ["a port parameter", `postgres://artifact_app@${HOST}/d?sslmode=verify-full&port=6543`],
  ["a password parameter", `postgres://artifact_app@${HOST}/d?sslmode=verify-full&password=hunter2`],
  ["uselibpqcompat", `postgres://artifact_app@${HOST}/d?sslmode=require&uselibpqcompat=true`],
  ["a custom host and no region", "postgres://artifact_app@db.internal.example/d?sslmode=verify-full"],
  ["a custom host with AWS_REGION", "postgres://artifact_app@db.internal.example/d?sslmode=verify-full", "eu-west-1"],
  ["the China partition host", "postgres://artifact_app@mydb.abc123.rds.cn-north-1.amazonaws.com.cn/d?sslmode=verify-full"],
];

describe("scripts/deploy/doctor.sh agrees with describeDatabaseAuth about rds-iam URLs", () => {
  it("found the doctor block to run", () => {
    expect(block).toMatch(/ARTIFACT_DATABASE_AUTH/);
  });

  it.each(CASES)("%s", (_name, databaseUrl, awsRegion) => {
    const app = describeDatabaseAuth({ mode: "rds-iam", databaseUrl, awsRegion }).ok;
    expect(doctorAccepts(databaseUrl, awsRegion)).toBe(app);
  });
});
