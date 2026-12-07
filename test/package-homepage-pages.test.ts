import { afterEach, expect, it, vi } from "vitest";
import { isValidElement, type ReactNode } from "react";
import { createUploadSession, recordUploadedFile } from "@/lib/upload-session";
import { preparePackage } from "@/lib/package-processing";
import { commitUploadedVersion } from "@/lib/sites";
import { getStorage } from "@/lib/storage";
import { closeDbForTests, createId, createShare, getVersion, getSiteBySlug } from "@/lib/db";
import { createShareToken, hashToken, hashPasscode } from "@/lib/share";
import { flushAfterResponseForTests } from "@/lib/after-response";
import { PACKAGE_ENTRY } from "@/lib/package-contract";
import { servePreviewFile } from "@/lib/preview";
import { testAudit } from "./helpers";
import ViewerPage from "@/app/s/[slug]/page";
import SharedViewPage from "@/app/v/[token]/page";
import SiteViewer from "@/components/site-viewer";
import PresentationViewer from "@/components/presentation-viewer";
import { POST as unlockShare } from "@/app/api/shares/[token]/unlock/route";
import { __resetRateLimitForTests } from "@/lib/ratelimit";

vi.mock("next/headers", () => ({ headers: async () => new Headers({ host: "x", "x-forwarded-proto": "https", cookie: "__Host-ah_anon=test" }), cookies: async () => ({ get: () => undefined }) }));
afterEach(async () => { await flushAfterResponseForTests(); await closeDbForTests(); vi.unstubAllEnvs(); __resetRateLimitForTests(); });

async function folder(paths = ["index.html", "nested/report.html"], slug?: string) {
  const previous = slug ? await getSiteBySlug(slug) : null;
  const session = await createUploadSession({ ownerKey: "a:test", targetSlug: slug, siteId: previous?.id, title: "Folder home", packageOptions: { source: "folder" } });
  for (const name of paths) {
    const bytes = Buffer.from(`<h1>${name}</h1>`);
    await getStorage().writeFileToVersion(session.siteId, session.versionId, name, bytes);
    await recordUploadedFile(session, name, bytes.length);
  }
  const packageMeta = await preparePackage(session);
  const result = await commitUploadedVersion(new Request("https://x/api/uploads", { headers: { cookie: "__Host-ah_anon=test" } }), { session, entry: PACKAGE_ENTRY, packageMeta, ctx: testAudit() });
  return { ...result, siteId: session.siteId };
}
function elements(node: ReactNode): { type: unknown; props: Record<string, unknown> }[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!isValidElement<{ children?: ReactNode; header?: ReactNode }>(node)) return [];
  return [{ type: node.type, props: node.props }, ...elements(node.props.children), ...elements(node.props.header)];
}
async function share(siteId: string, passcode?: string) {
  const token = createShareToken();
  await createShare({ id: createId("shr"), siteId, tokenHash: hashToken(token), policy: passcode ? "passcode" : "public", passcodeHash: passcode ? hashPasscode(passcode) : null, label: null, createdBy: null, createdAnonId: null, expiresAt: null, allowAi: false });
  return token;
}

it("selects a version-local homepage while preserving the stored directory entry", async () => {
  const first = await folder();
  await folder(["notes.txt"], first.slug);
  const args = (search: Record<string, string>) => ({ params: Promise.resolve({ slug: first.slug }), searchParams: Promise.resolve(search) });
  const selected = (tree: ReactNode) => elements(tree).find(element => element.type === SiteViewer)!.props.initialPackageFile;
  expect(selected(await ViewerPage(args({ version: first.versionId })))).toBe("index.html");
  expect(selected(await ViewerPage(args({})))).toBeUndefined();
  expect(selected(await ViewerPage(args({ version: first.versionId, view: "files" })))).toBeUndefined();
  expect(selected(await ViewerPage(args({ version: first.versionId, file: "nested/report.html", view: "files" })))).toBe("nested/report.html");
  expect(selected(await ViewerPage(args({ version: first.versionId, file: "../index.html" })))).toBeUndefined();
  expect((await getVersion(first.versionId))!.entry).toBe(PACKAGE_ENTRY);
});

it.each([false, true])("opens a root home in the normal and presentation share viewers (%s)", async presentation => {
  const result = await folder(["INDEX.HTM"]);
  const token = await share(result.siteId);
  const args = (extra = {}) => ({ params: Promise.resolve({ token }), searchParams: Promise.resolve({ presentation: presentation ? "1" : undefined, ...extra }) });
  const tree = await SharedViewPage(args());
  const preview = elements(tree).find(el => presentation ? el.type === PresentationViewer : el.type === "iframe")!;
  const url = new URL(preview.props.src as string, "https://x");
  expect(url.pathname).toBe(`/api/preview/${result.slug}/INDEX.HTM`);
  expect(url.searchParams.get("__artifact_share")).toBe(token);
  expect(url.searchParams.get("__artifact_version")).toBe(result.versionId);
  const directory = elements(await SharedViewPage(args({ view: "files" }))).find(el => presentation ? el.type === PresentationViewer : el.type === "iframe")!;
  expect(new URL(directory.props.src as string, "https://x").pathname).toBe(`/api/preview/${result.slug}`);
});

it("refreshes old directory chrome without changing stored bytes or applying new upload limits", async () => {
  const result = await folder();
  await getStorage().writeFileToVersion(result.siteId, result.versionId, PACKAGE_ENTRY, Buffer.from("<h1>Old directory</h1>"));
  vi.stubEnv("ARTIFACT_MAX_FILES", "1");
  const directory = await servePreviewFile(result.slug, [], result.versionId);
  expect(directory.status).toBe(200);
  expect(String(directory.body)).toContain('class="homepage-link" href="index.html"');
  expect(directory.headers["content-security-policy"]).not.toContain("allow-same-origin");
  expect(directory.headers["content-security-policy"]).not.toContain("allow-downloads");
  expect(Buffer.from(await getStorage().read(result.siteId, result.versionId, PACKAGE_ENTRY)).toString()).toBe("<h1>Old directory</h1>");
});

it("retains share context through passcode errors, success and rate limiting without reading a rejected body", async () => {
  vi.stubEnv("ARTIFACT_RATE_LIMIT", "on");
  vi.stubEnv("ARTIFACT_RATE_LIMIT_BURST", "3");
  vi.stubEnv("ARTIFACT_RATE_LIMIT_PER_MIN", "1");
  const result = await folder();
  const token = await share(result.siteId, "ABC234");
  const query = new URLSearchParams({ view: "files", version: result.versionId, presentation: "1" });
  const url = `https://x/api/shares/${token}/unlock?${query}`;
  const request = (passcode: string) => new Request(url, { method: "POST", body: new URLSearchParams({ passcode }) });
  for (const [code, error] of [["", "empty"], ["WRONG1", "wrong"], ["ABC234", null]]) {
    const response = await unlockShare(request(code!), { params: Promise.resolve({ token }) });
    const destination = new URL(response.headers.get("location")!);
    expect(destination.searchParams.get("e")).toBe(error);
    for (const [key, value] of query) expect(destination.searchParams.get(key)).toBe(value);
    if (!error) expect(response.headers.get("set-cookie")).toBeTruthy();
  }
  const limited = request("ABC234");
  const read = vi.spyOn(limited, "body", "get");
  const response = await unlockShare(limited, { params: Promise.resolve({ token }) });
  expect(new URL(response.headers.get("location")!).searchParams.get("e")).toBe("slow");
  expect(response.headers.get("location")).toContain("view=files");
  expect(read).not.toHaveBeenCalled();
  const form = elements(await SharedViewPage({ params: Promise.resolve({ token }), searchParams: Promise.resolve(Object.fromEntries(query)) })).find(el => el.type === "form")!;
  expect(form.props.action).toBe(`/api/shares/${token}/unlock?${query}`);
});

it("keeps large share passcode forms on the viewer instead of returning a JSON error", async () => {
  const result = await folder();
  const token = await share(result.siteId, "ABC234");
  const response = await unlockShare(new Request(`https://x/api/shares/${token}/unlock?view=files&presentation=1`, {
    method: "POST", body: new URLSearchParams({ passcode: "x".repeat(5000) }),
  }), { params: Promise.resolve({ token }) });
  expect(response.status).toBe(303);
  const destination = new URL(response.headers.get("location")!);
  expect(Object.fromEntries(destination.searchParams)).toEqual({ view: "files", presentation: "1", e: "wrong" });
});
