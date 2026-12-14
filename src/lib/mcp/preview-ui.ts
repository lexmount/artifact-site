import { translatorFor, type Locale } from "@/lib/i18n";
import "@/locales";

function labels(locale: Locale) {
  const t = translatorFor(locale);
  return {
    title: t("Artifact preview"), files: t("Files"), refresh: t("Refresh preview"), open: t("Open in Artifact Site"),
    waiting: t("Waiting for the artifact…"), loading: t("Loading preview…"),
    pending: t("Processing the upload. Check its status to preview the finished artifact."),
    fallback: t("Open the full page to view this artifact."),
    unavailable: t("Preview unavailable. Check access or refresh to try again."),
    expired: t("Preview access expired. Refresh to load more resources."),
  };
}

// Serialized into one self-contained resource. Only the host speaks JSON-RPC. The
// untrusted child may dismiss its own loading indicator, never dispatch a request.
function runPreview(base: string, copy: ReturnType<typeof labels>) {
  const files = document.querySelector<HTMLButtonElement>("#files")!;
  const refresh = document.querySelector<HTMLButtonElement>("#refresh")!;
  const open = document.querySelector<HTMLButtonElement>("#open")!;
  const address = document.querySelector<HTMLElement>("code")!;
  const notice = document.querySelector<HTMLElement>("[role=status]")!;
  const main = document.querySelector("main")!;
  files.textContent = copy.files;
  refresh.textContent = copy.refresh;
  open.textContent = copy.open;
  let slug = "", nextId = 1, pending = 0, opening = 0, timer = 0;
  let ready = false, tools = false, links = false, closed = false;
  let frame: HTMLIFrameElement | undefined;
  let expiresAt = 0;
  function send(body: object) {
    window.parent.postMessage({ jsonrpc: "2.0", ...body }, "*");
  }
  function status(text: string) {
    notice.textContent = text;
    notice.hidden = !text;
    send({ method: "ui/notifications/size-changed", params: { height: document.body.offsetHeight } });
  }
  function reset() {
    clearTimeout(timer);
    pending = 0;
    files.hidden = true;
    files.onclick = null;
    frame?.remove();
    frame = undefined;
  }
  function fail() {
    reset();
    status(copy.unavailable);
  }
  function load(version?: string) {
    reset();
    if (!tools) return status(copy.fallback);
    pending = ++nextId;
    status(copy.loading);
    timer = window.setTimeout(fail, 15000);
    send({ id: pending, method: "tools/call", params: {
      name: "artifact_site_preview", arguments: { slug, ...(version ? { version_id: version } : {}) },
    } });
  }
  function display(url: string) {
    clearTimeout(timer);
    frame?.remove();
    frame = document.createElement("iframe");
    frame.title = copy.title;
    frame.setAttribute("sandbox", "allow-scripts");
    frame.referrerPolicy = "no-referrer";
    frame.src = url;
    main.append(frame);
    timer = window.setTimeout(fail, 15000);
  }
  refresh.onclick = () => load();
  open.onclick = () => {
    opening = ++nextId;
    send({ id: opening, method: "ui/open-link", params: { url: address.textContent } });
  };
  window.addEventListener("securitypolicyviolation", event => {
    if (frame && event.effectiveDirective === "frame-src") fail();
  });
  window.addEventListener("message", event => {
    if (closed) return;
    if (frame && event.source === frame.contentWindow && event.data === "artifact:preview-ready") {
      clearTimeout(timer);
      status("");
      timer = window.setTimeout(() => status(copy.expired), Math.max(0, expiresAt - Date.now()));
      return;
    }
    const rpc = event.data;
    if (event.source !== window.parent || rpc?.jsonrpc !== "2.0") return;
    if (rpc.method === "ui/resource-teardown") {
      closed = true;
      reset();
      send({ id: rpc.id, result: {} });
    } else if (!ready && rpc.id === 1 && !rpc.method) {
      clearTimeout(timer);
      if (rpc.result?.protocolVersion !== "2026-01-26") return fail();
      const caps = rpc.result.hostCapabilities;
      const origins = caps?.sandbox?.csp?.frameDomains;
      tools = !!caps?.serverTools && (!Array.isArray(origins) || origins.includes(new URL(base).origin));
      links = !!caps?.openLinks;
      ready = true;
      send({ method: "ui/notifications/initialized" });
      status(copy.waiting);
    } else if (ready && rpc.method === "ui/notifications/tool-cancelled") {
      fail();
    } else if (ready && rpc.method === "ui/notifications/tool-result") {
      reset();
      opening = 0;
      address.hidden = open.hidden = refresh.hidden = true;
      address.textContent = slug = "";
      const result = rpc.params;
      if (!result || result.isError) return fail();
      let target = result._meta?.artifactPreview;
      // Some hosts forward content only. Use the original identifiers, never a URL.
      if (!target) {
        try {
          const data = JSON.parse(result.content[0].text);
          if (["uploading", "queued", "processing"].includes(data.status)) return status(copy.pending);
          if (data.status === "completed") target = data.result;
          else if (!data.status) target = data;
        } catch { return fail(); }
      }
      if (typeof target?.slug !== "string" || !/^[\w-]{1,200}$/.test(target.slug)) return fail();
      slug = target.slug;
      address.textContent = base + "/s/" + slug;
      address.hidden = links;
      open.hidden = !links;
      if (typeof target.versionId !== "string" || !/^[\w-]{1,200}$/.test(target.versionId)) return status(copy.fallback);
      refresh.hidden = !tools;
      load(target.versionId);
    } else if (opening && !rpc.method && rpc.id === opening) {
      opening = 0;
      if (rpc.error || rpc.result?.isError) {
        address.hidden = false;
        status(notice.textContent ?? "");
      }
    } else if (pending && !rpc.method && rpc.id === pending) {
      pending = 0;
      const meta = rpc.result?._meta;
      if (rpc.error || rpc.result?.isError) return fail();
      if (meta?.linkOnly) {
        clearTimeout(timer);
        refresh.hidden = true;
        return status(copy.fallback);
      }
      const url = meta?.previewUrl;
      const prefix = base + "/api/preview/" + slug + "~";
      // A homepage can be at the root or inside one enclosing folder. Never
      // navigate to an arbitrary result URL or let URL normalization escape the key.
      if (typeof url !== "string" || !url.startsWith(prefix)) return fail();
      const path = url.slice(prefix.length);
      const match = /^(m1\.[\w-]+)(?:\/(?:[^/?#\\]+\/)?index\.html?)?$/i.exec(path);
      if (!match || new URL(url).href !== url) return fail();
      expiresAt = Date.now() + 300000;
      if (meta.showFiles === true) {
        const directory = prefix + match[1];
        files.hidden = false;
        files.onclick = () => {
          if (Date.now() >= expiresAt) return status(copy.expired);
          status(copy.loading);
          display(directory);
        };
      }
      display(url);
    }
  });
  timer = window.setTimeout(fail, 10000);
  send({ id: 1, method: "ui/initialize", params: {
    protocolVersion: "2026-01-26", appInfo: { name: "artifact-site", version: "1.0.0" }, appCapabilities: {},
  } });
}

export function previewUi(publicBase: string, locale: Locale): string {
  const copy = labels(locale);
  const args = JSON.stringify([publicBase, copy]).replace(/</g, "\\u003c");
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${copy.title}</title>
<style>
:root{color-scheme:light dark;font:14px/1.5 system-ui,sans-serif}
body{margin:0;color:var(--color-text-primary,CanvasText);background:var(--color-background-primary,Canvas)}
header{display:flex;align-items:center;gap:8px;padding:10px 12px;flex-wrap:wrap}
strong{margin-inline-end:auto;font-weight:600}
button{font:inherit;border:1px solid color-mix(in srgb,currentColor 22%,transparent);border-radius:8px;padding:5px 10px;background:none;color:inherit;cursor:pointer}
button:hover{background:color-mix(in srgb,currentColor 7%,transparent)}
#open{color:Canvas;background:CanvasText}code{user-select:all;overflow-wrap:anywhere}
p,code{margin:0;padding:12px}code:not([hidden]){display:block}
iframe{border:none;border-top:1px solid #8884;width:100%;height:440px;display:block;background:white}
</style></head><body><header><strong>${copy.title}</strong><button id="files" hidden></button><button id="refresh" hidden></button><button id="open" hidden></button></header>
<code hidden></code><main><p role="status">${copy.waiting}</p></main>
<script>(${runPreview.toString()})(...${args})</script></body></html>`;
}
