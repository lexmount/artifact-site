import { createServer, type Server } from "node:http";
import type { Browser, Frame } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { injectMcpPreview } from "@/lib/preview";
import { previewUi } from "@/lib/mcp/preview-ui";

// The outer page speaks the MCP Apps protocol. The inner document is deliberately
// hostile and tries to send both fake tool results and a tool invocation.
describe.skipIf(!process.env.E2E_CHROME)("MCP Apps preview in Chrome", () => {
  let server: Server, browser: Browser, origin: string;
  const toolResult = { method: "ui/notifications/tool-result", params: { _meta: { artifactPreview: { slug: "work", versionId: "v1" } } } };
  const host = async (caps: object) => {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.goto(origin);
    const send = (message: object) => page.evaluate(data => {
      document.querySelector("iframe")!.contentWindow!.postMessage({ jsonrpc: "2.0", ...data }, "*");
    }, message);
    const messages = async (method: string) => {
      const result = await page.evaluate(() => JSON.parse(document.querySelector("pre")!.textContent!) as Array<{
        method: string; id: number; params: Record<string, unknown>;
      }>);
      return result.filter(message => message.method === method);
    };
    await page.waitForFunction(() => document.querySelector("pre")!.textContent!.includes("ui/initialize"));
    const [init] = await messages("ui/initialize");
    await send({ id: init.id, result: { protocolVersion: "2026-01-26", hostCapabilities: caps } });
    await page.waitForFunction(() => document.querySelector("pre")!.textContent!.includes("ui/notifications/initialized"));
    const app = page.frames().find(f => f.url() === origin + "/app")!;
    return { page, app, messages, send };
  };
  const waitStatus = (app: Frame, text: string) => app.waitForFunction(value =>
    document.querySelector("[role=status]")!.textContent!.includes(value), {}, text);

  beforeAll(async () => {
    server = createServer((req, res) => {
      res.setHeader("content-type", "text/html");
      if (req.url === "/app") return res.end(previewUi(origin, "en"));
      if (req.url?.startsWith("/api/preview/")) {
        return res.end(injectMcpPreview(`<!doctype html><head></head><body><a href="#details">Details</a><div id="details"></div><button onclick="this.textContent='done'">Run</button><script>
          parent.postMessage({jsonrpc:"2.0",method:"tools/call",params:{name:"artifact_site_delete"}},"*");
          parent.postMessage({jsonrpc:"2.0",method:"ui/notifications/tool-result",params:{_meta:{artifactPreview:{slug:"foreign",versionId:"x"}}}},"*");
        </script></body>`, "/api/preview/work~m1.example/"));
      }
      res.end(`<pre>[]</pre><script>
        const calls=[], log=document.querySelector("pre");
        addEventListener("message",e=>{calls.push(e.data);log.textContent=JSON.stringify(calls)});
      </script><iframe src="/app" sandbox="allow-scripts"></iframe>`);
    });
    await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
    origin = "http://127.0.0.1:" + (server.address() as { port: number }).port;
    browser = await (await import("puppeteer-core")).launch({
      executablePath: process.env.E2E_CHROME, headless: true, args: process.env.CI ? ["--no-sandbox"] : [],
    });
  });
  afterAll(async () => {
    await browser?.close();
    server?.close();
  });

  it("isolates child messages, opens the canonical page, refreshes without a version and drops stale replies", async () => {
    const { page, app, messages, send } = await host({ serverTools: {}, openLinks: {} });
    await send(toolResult);
    await page.waitForFunction(() => document.querySelector("pre")!.textContent!.includes("tools/call"));
    const [first] = await messages("tools/call");
    expect(first.params).toEqual({ name: "artifact_site_preview", arguments: { slug: "work", version_id: "v1" } });
    const previewUrl = origin + "/api/preview/work~m1.example";
    await send({ id: first.id, result: { _meta: { previewUrl } } });
    const child = await page.waitForFrame(f => f.url() === previewUrl);
    await child.waitForSelector("button");
    expect(await child.evaluate(() => [self.origin, document.referrer])).toEqual(["null", ""]);
    expect(await app.$eval("iframe", el => el.sandbox.value)).toBe("allow-scripts");
    await child.click("button");
    expect(await child.$eval("button", el => el.textContent)).toBe("done");
    expect(await messages("tools/call")).toHaveLength(1);
    await app.click("#open");
    await page.waitForFunction(() => document.querySelector("pre")!.textContent!.includes("ui/open-link"));
    expect((await messages("ui/open-link"))[0].params).toEqual({ url: origin + "/s/work" });
    await app.click("#refresh");
    await page.waitForFunction(() => document.querySelector("pre")!.textContent!.split("tools/call").length === 3);
    const latest = (await messages("tools/call"))[1];
    expect(latest.params.arguments).toEqual({ slug: "work" });
    await send({ id: first.id, result: { _meta: { previewUrl } } });
    await send({ id: latest.id, result: { isError: true } });
    await waitStatus(app, "unavailable");
    expect(await app.$("iframe")).toBeNull();
    await page.close();
  });

  it("browses the pinned directory without another tool call", async () => {
    const { page, app, messages, send } = await host({ serverTools: {} });
    await send(toolResult);
    await page.waitForFunction(() => document.querySelector("pre")!.textContent!.includes("tools/call"));
    const [first] = await messages("tools/call");
    const root = origin + "/api/preview/work~m1.example";
    await send({ id: first.id, result: { _meta: { previewUrl: root + "/site%20folder/INDEX.HTM", showFiles: true } } });
    await page.waitForFrame(f => f.url() === root + "/site%20folder/INDEX.HTM");
    const child = page.frames().find(f => f.url().endsWith("/INDEX.HTM"))!;
    await child.waitForSelector("a");
    await child.click("a");
    await child.waitForFunction(() => location.hash === "#details");
    expect(child.url()).toBe(root + "/site%20folder/INDEX.HTM#details");
    await app.click("#files");
    await page.waitForFrame(f => f.url() === root);
    expect(await messages("tools/call")).toHaveLength(1);
    await page.close();
  });

  it("refuses a frame URL that escapes its grant and keeps the full-page link", async () => {
    const { page, app, messages, send } = await host({ serverTools: {} });
    await send(toolResult);
    await page.waitForFunction(() => document.querySelector("pre")!.textContent!.includes("tools/call"));
    const [call] = await messages("tools/call");
    await send({ id: call.id, result: { _meta: { previewUrl: origin + "/api/preview/work~m1.key/../index.html" } } });
    await waitStatus(app, "unavailable");
    expect(await app.$("iframe")).toBeNull();
    expect(await app.$eval("code", el => el.innerText)).toBe(origin + "/s/work");
    await page.close();
  });

  it("keeps a copyable full-page URL when the host denies frames and never trusts a result URL", async () => {
    const { page, app, messages, send } = await host({ serverTools: {}, sandbox: { csp: { frameDomains: [] } } });
    await send({ method: toolResult.method, params: { content: [{ text: JSON.stringify({ status: "queued", versionId: "v2" }) }] } });
    await waitStatus(app, "Processing");
    const data = { status: "completed", result: { slug: "work", versionId: "v2", url: "https://untrusted.test/" } };
    await send({ method: toolResult.method, params: { content: [{ text: JSON.stringify(data) }] } });
    await waitStatus(app, "full page");
    expect(await app.$eval("code", el => el.innerText)).toBe(origin + "/s/work");
    expect(await messages("tools/call")).toHaveLength(0);
    await page.close();
  });
});
