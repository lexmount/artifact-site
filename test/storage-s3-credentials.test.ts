// Where S3Storage gets its credentials. The key pair is optional: without it the AWS SDK's default
// credential chain applies, which is what EKS Pod Identity and IRSA use. These tests run real HTTP
// servers for each party the SDK talks to (the Pod Identity agent, STS, and S3 itself), so they
// prove the request that reaches S3 is signed with the credentials that party handed out.
import { createServer, type IncomingMessage, type Server } from "node:http";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { S3Storage } from "@/lib/storage-s3";

const MANAGED = [
  "ARTIFACT_S3_ENDPOINT", "ARTIFACT_S3_BUCKET", "ARTIFACT_S3_REGION", "ARTIFACT_S3_ACCESS_KEY_ID",
  "ARTIFACT_S3_SECRET_ACCESS_KEY", "ARTIFACT_S3_FORCE_PATH_STYLE",
  "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_SESSION_TOKEN", "AWS_PROFILE", "AWS_DEFAULT_PROFILE",
  "AWS_CONFIG_FILE", "AWS_SHARED_CREDENTIALS_FILE", "AWS_REGION", "AWS_DEFAULT_REGION",
  "AWS_CONTAINER_CREDENTIALS_FULL_URI", "AWS_CONTAINER_CREDENTIALS_RELATIVE_URI", "AWS_CONTAINER_AUTHORIZATION_TOKEN",
  "AWS_CONTAINER_AUTHORIZATION_TOKEN_FILE", "AWS_ROLE_ARN", "AWS_WEB_IDENTITY_TOKEN_FILE", "AWS_ROLE_SESSION_NAME",
  "AWS_ENDPOINT_URL_STS", "AWS_STS_REGIONAL_ENDPOINTS", "AWS_EC2_METADATA_DISABLED",
] as const;

type Seen = { method: string; url: string; headers: IncomingMessage["headers"]; body: string };
type Fake = { url: string; seen: Seen[]; server: Server };

async function listen(handler: (req: IncomingMessage, body: string) => { status?: number; headers?: Record<string, string>; body?: string }): Promise<Fake> {
  const seen: Seen[] = [];
  const server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const body = Buffer.concat(chunks).toString("utf8");
      seen.push({ method: req.method ?? "", url: req.url ?? "", headers: req.headers, body });
      const reply = handler(req, body);
      res.writeHead(reply.status ?? 200, reply.headers ?? {});
      res.end(reply.body ?? "");
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as { port: number };
  return { url: `http://127.0.0.1:${port}`, seen, server };
}

const saved: Record<string, string | undefined> = {};
let dir: string;
const open: Fake[] = [];

beforeEach(async () => {
  for (const k of MANAGED) { saved[k] = process.env[k]; delete process.env[k]; }
  dir = await mkdtemp(path.join(tmpdir(), "artifact-s3-credentials-"));
  // Nothing may reach the EC2 metadata service from a test, whatever the host is.
  process.env.AWS_EC2_METADATA_DISABLED = "true";
});
afterEach(async () => {
  for (const k of MANAGED) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
  await Promise.all(open.splice(0).map((f) => new Promise((resolve) => f.server.close(resolve))));
  await rm(dir, { recursive: true, force: true });
});

/** A fake S3 that accepts PutObject, with the bucket addressed by path so it works on 127.0.0.1. */
async function fakeS3(): Promise<Fake> {
  const s3 = await listen(() => ({ headers: { ETag: '"etag"' } }));
  open.push(s3);
  process.env.ARTIFACT_S3_ENDPOINT = s3.url;
  process.env.ARTIFACT_S3_BUCKET = "artifact-bucket";
  process.env.ARTIFACT_S3_REGION = "us-east-1";
  process.env.ARTIFACT_S3_FORCE_PATH_STYLE = "true";
  return s3;
}

async function putOneObject(): Promise<void> {
  await new S3Storage().writeFileToVersion("site_creds", "ver_creds", "index.html", new TextEncoder().encode("<p>hi</p>"));
}

function authorization(fake: Fake): string {
  const put = fake.seen.find((r) => r.method === "PUT");
  expect(put, "S3 received a PutObject").toBeDefined();
  return String(put?.headers.authorization);
}

describe("S3Storage credentials", () => {
  it("signs with the configured key pair when one is set", async () => {
    const s3 = await fakeS3();
    process.env.ARTIFACT_S3_ACCESS_KEY_ID = "AKIDSTATICKEY";
    process.env.ARTIFACT_S3_SECRET_ACCESS_KEY = "static-secret";
    await putOneObject();
    const put = s3.seen.find(request => request.method === "PUT")!;
    expect(new URL(put.url, s3.url).pathname).toBe("/artifact-bucket/sites/site_creds/ver_creds/index.html");
    expect(authorization(s3)).toMatch(/Credential=AKIDSTATICKEY\/\d{8}\/us-east-1\/s3\/aws4_request/);
  });

  it("uses EKS Pod Identity credentials when no key pair is set", async () => {
    const s3 = await fakeS3();
    const tokenFile = path.join(dir, "pod-identity-token");
    await writeFile(tokenFile, "projected-service-account-token");
    const agent = await listen(() => ({
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        AccessKeyId: "ASIAPODIDENTITY", SecretAccessKey: "pod-identity-secret", Token: "pod-identity-session",
        Expiration: new Date(Date.now() + 3_600_000).toISOString(),
      }),
    }));
    open.push(agent);
    // The variables the Pod Identity webhook injects (the agent address is loopback here).
    process.env.AWS_CONTAINER_CREDENTIALS_FULL_URI = `${agent.url}/v1/credentials`;
    process.env.AWS_CONTAINER_AUTHORIZATION_TOKEN_FILE = tokenFile;

    await putOneObject();

    expect(agent.seen[0]?.headers.authorization).toBe("projected-service-account-token");
    expect(authorization(s3)).toMatch(/Credential=ASIAPODIDENTITY\/\d{8}\/us-east-1\/s3\/aws4_request/);
    expect(s3.seen.find((r) => r.method === "PUT")?.headers["x-amz-security-token"]).toBe("pod-identity-session");
  });

  it("uses IRSA (a web identity token exchanged at STS) when no key pair is set", async () => {
    const s3 = await fakeS3();
    const tokenFile = path.join(dir, "web-identity-token");
    await writeFile(tokenFile, "irsa-oidc-jwt");
    const sts = await listen(() => ({
      headers: { "Content-Type": "text/xml" },
      body: `<AssumeRoleWithWebIdentityResponse xmlns="https://sts.amazonaws.com/doc/2011-06-15/"><AssumeRoleWithWebIdentityResult>`
        + `<Credentials><AccessKeyId>ASIAIRSAROLE</AccessKeyId><SecretAccessKey>irsa-secret</SecretAccessKey>`
        + `<SessionToken>irsa-session</SessionToken><Expiration>${new Date(Date.now() + 3_600_000).toISOString()}</Expiration></Credentials>`
        + `<AssumedRoleUser><AssumedRoleId>AROAEXAMPLE:artifact-site</AssumedRoleId><Arn>arn:aws:sts::123456789012:assumed-role/artifact-site/artifact-site</Arn></AssumedRoleUser>`
        + `</AssumeRoleWithWebIdentityResult></AssumeRoleWithWebIdentityResponse>`,
    }));
    open.push(sts);
    // The variables the IRSA webhook injects, plus the STS address of this test.
    process.env.AWS_ROLE_ARN = "arn:aws:iam::123456789012:role/artifact-site";
    process.env.AWS_WEB_IDENTITY_TOKEN_FILE = tokenFile;
    process.env.AWS_ROLE_SESSION_NAME = "artifact-site";
    process.env.AWS_ENDPOINT_URL_STS = sts.url;
    process.env.AWS_REGION = "us-east-1";

    await putOneObject();

    const exchange = sts.seen[0];
    expect(exchange?.body).toContain("Action=AssumeRoleWithWebIdentity");
    expect(exchange?.body).toContain("WebIdentityToken=irsa-oidc-jwt");
    expect(exchange?.body).toContain("RoleArn=arn%3Aaws%3Aiam%3A%3A123456789012%3Arole%2Fartifact-site");
    expect(authorization(s3)).toMatch(/Credential=ASIAIRSAROLE\/\d{8}\/us-east-1\/s3\/aws4_request/);
    expect(s3.seen.find((r) => r.method === "PUT")?.headers["x-amz-security-token"]).toBe("irsa-session");
  });

  it("prefers the configured key pair over an identity the pod also has", async () => {
    const s3 = await fakeS3();
    process.env.ARTIFACT_S3_ACCESS_KEY_ID = "AKIDSTATICKEY";
    process.env.ARTIFACT_S3_SECRET_ACCESS_KEY = "static-secret";
    process.env.AWS_CONTAINER_CREDENTIALS_FULL_URI = "http://127.0.0.1:9/never-called";
    await putOneObject();
    expect(authorization(s3)).toContain("Credential=AKIDSTATICKEY/");
  });

  it("refuses a half-set key pair instead of silently falling back to the chain", async () => {
    await fakeS3();
    process.env.ARTIFACT_S3_ACCESS_KEY_ID = "AKIDONLY";
    expect(() => new S3Storage()).toThrow(/must be set together/);
    delete process.env.ARTIFACT_S3_ACCESS_KEY_ID;
    process.env.ARTIFACT_S3_SECRET_ACCESS_KEY = "secret-only";
    expect(() => new S3Storage()).toThrow(/must be set together/);
  });

  it("needs a region, not an endpoint, for AWS S3 itself", () => {
    process.env.ARTIFACT_S3_BUCKET = "artifact-bucket";
    expect(() => new S3Storage()).toThrow(/ARTIFACT_S3_REGION is required/);
    process.env.ARTIFACT_S3_REGION = "eu-west-1";
    expect(() => new S3Storage()).not.toThrow();
    process.env.ARTIFACT_S3_ENDPOINT = "https://s3.example.test";
    delete process.env.ARTIFACT_S3_REGION;
    expect(() => new S3Storage()).not.toThrow(); // a custom endpoint keeps the us-east-1 default
  });

  it("still needs a bucket", () => {
    expect(() => new S3Storage()).toThrow(/ARTIFACT_S3_BUCKET is missing/);
  });
});
