// RDS IAM database authentication against a REAL Postgres. Skipped unless ARTIFACT_DATABASE_URL is
// set, like db-postgres.integration.test.ts, and run by the same `make test-pg` and CI job:
//   ARTIFACT_DATABASE_URL=postgres://user:pw@host:5432/db?sslmode=disable \
//   npx vitest run test/db-rds-iam.integration.test.ts
//
// A local Postgres cannot verify an AWS signature, so a role's password stands in for the IAM token:
// whatever the token source returns is what the pool must send for each new connection. The test
// changes that password while the store runs and checks that new connections follow it, for the
// metadata pool and for the LISTEN / NOTIFY connections of the version-event bus.
import { randomBytes } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import pg from "pg";
import { PostgresStore } from "@/lib/db-postgres";
import { setDatabaseAuthOptionsForTests } from "@/lib/db-iam";
import { closeSiteEventsForTests, notifySiteVersion, subscribeSiteVersion, type SiteVersionEvent } from "@/lib/site-events";

const live = Boolean(process.env.ARTIFACT_DATABASE_URL);
const adminUrl = process.env.ARTIFACT_DATABASE_URL ?? "";
const suffix = randomBytes(6).toString("hex");
// The role gets a schema of its own, first on its search_path, so the store's unqualified CREATE TABLE
// statements land there and the shared test database is left as it was found.
const role = `iam_${suffix}`;
const secret = () => randomBytes(24).toString("hex");

const SAVED = ["ARTIFACT_DATABASE_URL", "ARTIFACT_DATABASE_AUTH", "ARTIFACT_DB_DRIVER", "AWS_REGION"] as const;
const saved: Record<string, string | undefined> = {};

describe.skipIf(!live)("PostgresStore with RDS IAM authentication — live Postgres", () => {
  let admin: pg.Pool;
  const open: PostgresStore[] = [];

  /** The database URL a deployment would configure: the role, and no password. */
  function roleUrl(withPassword?: string): string {
    const url = new URL(adminUrl);
    url.username = role;
    url.password = withPassword ?? "";
    return url.toString();
  }

  /** Plain-text test Postgres, and a token source the test controls instead of the AWS signer. */
  function signWith(token: () => Promise<string>): void {
    setDatabaseAuthOptionsForTests({ rdsIamToken: token, requireTls: false });
  }

  function store(token: () => Promise<string>): PostgresStore {
    signWith(token);
    const s = new PostgresStore();
    open.push(s);
    return s;
  }

  /** A pool replaces a dropped connection on its next use, so allow it a moment. */
  async function eventually<T>(work: () => Promise<T>, withinMs = 15_000): Promise<T> {
    const deadline = Date.now() + withinMs;
    for (;;) {
      try { return await work(); } catch (error) {
        if (Date.now() > deadline) throw error;
        await delay(200);
      }
    }
  }

  async function dropSessions(): Promise<void> {
    await admin.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE usename = $1", [role]);
  }

  beforeAll(async () => {
    for (const k of SAVED) saved[k] = process.env[k];
    admin = new pg.Pool({ connectionString: adminUrl, max: 1 });
    await admin.query(`CREATE ROLE ${role} LOGIN PASSWORD '${secret()}'`);
    await admin.query(`CREATE SCHEMA ${role} AUTHORIZATION ${role}`);
    await admin.query(`ALTER ROLE ${role} SET search_path = ${role}`);
    process.env.ARTIFACT_DATABASE_AUTH = "rds-iam";
    process.env.ARTIFACT_DB_DRIVER = "postgres"; // the version-event bus picks its transport from this
    process.env.AWS_REGION = "us-east-1"; // the host is 127.0.0.1, which names no region
    process.env.ARTIFACT_DATABASE_URL = roleUrl();
  });

  afterEach(async () => {
    await closeSiteEventsForTests();
    await Promise.all(open.splice(0).map((s) => s.close()));
  });

  afterAll(async () => {
    await dropSessions().catch(() => {});
    await admin.query(`DROP SCHEMA IF EXISTS ${role} CASCADE`).catch(() => {});
    await admin.query(`DROP ROLE IF EXISTS ${role}`).catch(() => {});
    await admin.end();
    setDatabaseAuthOptionsForTests({});
    for (const k of SAVED) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
  });

  it("every new connection authenticates with the token source's latest value", async () => {
    let token = secret();
    await admin.query(`ALTER ROLE ${role} PASSWORD '${token}'`);
    let signed = 0;
    const s = store(async () => { signed += 1; return token; });
    await s.init(); // creates the schema as the IAM role, over connections it signed for
    // pg emits an error on the pool when the server drops one of its idle connections, as below.
    (s as unknown as { pool: pg.Pool }).pool.on("error", () => {});
    expect(signed).toBeGreaterThan(0);
    expect(await s.getSite("does-not-exist")).toBeNull();

    // Rotate the credential and drop the sessions the pool holds, as a failover or restart would.
    // Every new connection can only succeed with the new token, because the old one no longer
    // matches the role's password.
    for (let round = 0; round < 2; round++) {
      token = secret();
      await admin.query(`ALTER ROLE ${role} PASSWORD '${token}'`);
      await dropSessions();
      const before = signed;
      expect(await eventually(() => s.getSite("does-not-exist"))).toBeNull();
      expect(signed).toBeGreaterThan(before);
    }
  });

  it("version events cross the bus over LISTEN and NOTIFY connections that sign their own tokens", async () => {
    let token = secret();
    await admin.query(`ALTER ROLE ${role} PASSWORD '${token}'`);
    signWith(async () => token);
    const received: SiteVersionEvent[] = [];
    const unsubscribe = subscribeSiteVersion("site_iam_events", (event) => received.push(event));
    try {
      // The listener starts lazily and LISTEN may not be registered yet, so publish until it hears.
      const publishUntilHeard = (versionId: string, withinMs: number) => eventually(async () => {
        notifySiteVersion("site_iam_events", versionId);
        await delay(300);
        expect(received).toContainEqual({ siteId: "site_iam_events", versionId });
      }, withinMs);
      await publishUntilHeard("ver_before_rotation", 15_000);

      // Rotate the credential and drop the sessions, including the listener's. Both the short-lived
      // NOTIFY connection and the listener's reconnect (after its 3 s delay) can only succeed with the
      // new token, because the old one no longer matches the role's password.
      token = secret();
      await admin.query(`ALTER ROLE ${role} PASSWORD '${token}'`);
      await dropSessions();
      await publishUntilHeard("ver_after_rotation", 25_000);
    } finally {
      unsubscribe();
    }
  });

  it("a token the server rejects fails startup, and the failure does not echo it", async () => {
    await admin.query(`ALTER ROLE ${role} PASSWORD '${secret()}'`);
    const wrong = `wrong-token-${randomBytes(8).toString("hex")}`;
    const failure = await store(async () => wrong).init().then(() => "", (e: unknown) => String(e instanceof Error ? e.message : e));
    expect(failure).toMatch(/password authentication failed/);
    expect(failure).not.toContain(wrong);
  });

  it("a token that cannot be signed fails startup instead of serving", async () => {
    const failure = await store(async () => { throw new Error("no AWS credentials in test"); })
      .init().then(() => "", (e: unknown) => String(e instanceof Error ? e.message : e));
    expect(failure).toMatch(/no AWS credentials in test/);
  });

  it("refuses a URL that still carries a password before it opens any connection", async () => {
    const password = secret();
    process.env.ARTIFACT_DATABASE_URL = roleUrl(password);
    try {
      const failure = await store(async () => password).init().then(() => "", (e: unknown) => String(e instanceof Error ? e.message : e));
      expect(failure).toMatch(/must not contain a password/);
      expect(failure).not.toContain(password);
    } finally {
      process.env.ARTIFACT_DATABASE_URL = roleUrl();
    }
  });
});
