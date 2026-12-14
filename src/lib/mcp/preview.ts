import "server-only";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { getSiteBySlug, getVersion } from "@/lib/db";
import { documentViewerConfig } from "@/lib/document-site";
import { localeFromRequest } from "@/lib/i18n-server";
import { packagePreviewPath } from "@/lib/package-preview-url";
import { packageHomepage } from "@/lib/package-homepage";
import { authorizePreview } from "@/lib/preview-access";
import { previewBaseHref } from "@/lib/preview-key";
import { getStorage, safeRelativePath } from "@/lib/storage";
import { previewUi } from "./preview-ui";

const resourceUri = "ui://artifact-site/preview";
export const previewMime = "text/html;profile=mcp-app";
const triggers = new Set(["artifact_site_publish", "artifact_site_edit", "artifact_site_update", "artifact_site_upload_status", "artifact_site_open"]);
const id = z.string().regex(/^[A-Za-z0-9_-]{1,200}$/);
const target = z.object({ slug: id, versionId: id });
const completed = z.object({ status: z.literal("completed"), result: target }).transform(job => job.result);

export function previewToolUi(name: string) {
  // Opt every other tool out of the app bridge, including writes and sharing.
  return { visibility: [name === "artifact_site_preview" ? "app" : "model"], ...(triggers.has(name) ? { resourceUri } : {}) };
}

/** Retain only the published identifiers. A queued job has no readable version yet. */
export function previewMetadata(name: string, data: unknown) {
  if (!triggers.has(name)) return {};
  const result = data && typeof data === "object" && "status" in data
    ? completed.safeParse(data)
    : target.safeParse(data);
  return result.success ? { _meta: { artifactPreview: result.data } } : {};
}

const refused = (): CallToolResult => ({ isError: true, content: [{ type: "text", text: "Artifact or version unavailable" }] });

async function preview(request: Request, base: string, slug: string, versionId?: string, open = false): Promise<CallToolResult> {
  const site = await getSiteBySlug(slug);
  if (!site) return refused();
  // Carry only this connection's identity. Do not inherit cookies, share links,
  // management headers or selectors from the request or the conversation.
  const url = new URL(base + "/s/" + slug);
  if (versionId) url.searchParams.set("v", versionId);
  const identity = new Request(url, { headers: { authorization: request.headers.get("authorization") ?? "" }, signal: request.signal });
  const access = await authorizePreview(identity, site, null, "mcp");
  if (!access?.key) return refused();
  const artifact = { slug, versionId: access.versionId };
  if (open) return {
    content: [{ type: "text", text: JSON.stringify({ ...artifact, kind: site.kind, url: url.href }) }],
    _meta: { artifactPreview: artifact },
  };

  const version = await getVersion(access.versionId);
  if (!version || version.siteId !== site.id) return refused();
  if (site.kind === "document") {
    // Office versions without a saved conversion have a download card only.
    // Inspect the generated wrapper, never the original or a fresh conversion.
    const storage = getStorage();
    const entry = await storage.readRange(site.id, version.id, safeRelativePath(version.entry), 0, 256 * 1024 - 1);
    const pdf = documentViewerConfig(Buffer.from(entry.bytes).toString("utf8"))?.file;
    if (!pdf || !/\.pdf$/i.test(pdf) || await storage.stat(site.id, version.id, safeRelativePath(pdf)) !== "file") {
      return { content: [{ type: "text", text: "Open the artifact page to view this document." }], _meta: { linkOnly: true } };
    }
  }
  const root = previewBaseHref(slug, access.key).slice(0, -1);
  const path = packagePreviewPath(root, packageHomepage(version.packageMeta));
  return {
    content: [{ type: "text", text: "Preview ready" }],
    _meta: { previewUrl: new URL(path, base).href, ...(version.packageMeta ? { showFiles: true } : {}) },
  };
}

export function registerPreview(server: McpServer, request: Request, publicBase: string) {
  const csp = { frameDomains: [new URL(publicBase).origin], connectDomains: [], resourceDomains: [] };
  const metadata = { mimeType: previewMime, _meta: { ui: { csp } } };
  server.registerResource("preview", resourceUri, metadata, async () => ({
    contents: [{ uri: resourceUri, ...metadata, text: previewUi(publicBase, localeFromRequest(request)) }],
  }));
  const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
  server.registerTool("artifact_site_open", {
    title: "Open an artifact", annotations, _meta: { ui: previewToolUi("artifact_site_open") },
    description: "Show an existing artifact in the conversation by slug. Requires view access only. Includes a link to the full page.",
    inputSchema: z.strictObject({ slug: id }),
  }, ({ slug }) => preview(request, publicBase, slug, undefined, true).catch(refused));
  server.registerTool("artifact_site_preview", {
    title: "Load a preview", annotations, _meta: { ui: previewToolUi("artifact_site_preview") },
    description: "Load the authorized version in the preview frame. Omit version_id to refresh.",
    inputSchema: z.strictObject({ slug: id, version_id: id.optional() }),
  }, ({ slug, version_id }) => preview(request, publicBase, slug, version_id).catch(refused));
}
