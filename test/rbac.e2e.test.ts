import type { HTTPRequest, Page } from "puppeteer-core";
import { putTenantAdmin } from "@/lib/role-bindings";
// Final-image acceptance against a disposable Postgres shared with the server.
// scripts/test-image.sh supplies both RBAC_E2E_URL and ARTIFACT_DATABASE_URL.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Browser } from "puppeteer-core";
import { closeDbForTests, createId, rbacQuery, upsertUser } from "@/lib/db";
import { mintSession } from "@/lib/session";


async function chooseAudience(page: Page, value: string) {
  const selector = `.sharing-audiences input[type=radio][value="${value}"]:not(:disabled)`;
  await page.waitForSelector(selector);
  const closed = await page.$('.access-choices:not([open]) > summary');
  if (closed) await closed.click();
  await page.locator(selector).click();
}
const base = process.env.RBAC_E2E_URL;
let browser: Browser;
async function actor(email?: string) {
  const user = await upsertUser({
    authProvider: "rbac-e2e",
    providerSubject: createId("test"),
    email: email ?? `${createId("user")}@example.com`,
    emailVerified: true,
  });
  const { cookie, session } = await mintSession(new Request(base!), user.id);
  return { user, session, cookie: cookie.split(";")[0] };
}
async function api(
  path: string,
  cookie: string,
  method = "GET",
  body?: unknown,
) {
  return fetch(`${base}${path}`, {
    method,
    headers: { cookie, origin: base!, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
describe.skipIf(!base || !process.env.ARTIFACT_DATABASE_URL)(
  "RBAC browser acceptance",
  () => {
    beforeAll(async () => {
      const { default: puppeteer } = await import("puppeteer-core");
      browser = await puppeteer.launch({
        executablePath:
          process.env.E2E_CHROME ||
          "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        headless: true,
        args: process.env.CI ? ["--no-sandbox"] : [],
      });
    });
    afterAll(async () => {
      await browser?.close();
      await closeDbForTests();
    });
    it("opens a private editable link and loads relative assets inside its sandbox", async () => {
      const owner = await actor(),
        editor = await actor();
      const created = await api("/api/sites", owner.cookie, "POST", {
        mode: "folder",
        files: [
          {
            path: "index.html",
            content:
              '<html><head><title>RBAC test</title></head><body><h1>Shared editing</h1><img src="asset.svg" width="60" height="60"></body></html>',
          },
          {
            path: "asset.svg",
            content:
              '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="green"/></svg>',
          },
        ],
      });
      expect(created.status).toBe(200);
      const site = await created.json();
      const visibility = await api(
        `/api/sites/${site.slug}/sharing`,
        owner.cookie,
        "PUT",
        { visibility: "private" },
      );
      expect(visibility.status, await visibility.text()).toBe(200);
      const shared = await api(
        `/api/sites/${site.slug}/shares`,
        owner.cookie,
        "POST",
        { policy: "login", mode: "edit" },
      );
      expect(shared.status).toBe(201);
      const share = await shared.json();
      const token = new URL(share.url).pathname.split("/").pop()!;
      const context = await browser.createBrowserContext();
      const [name, value] = editor.cookie.split("=");
      await context.setCookie({
        name,
        value,
        domain: new URL(base!).hostname,
        path: "/",
      });
      const page = await context.newPage();
      await page.setExtraHTTPHeaders({ "accept-language": "en-US" });
      await page.goto(`${base}/v/${token}`, { waitUntil: "networkidle0" });
      const readerFrame = page.frames().find((f) => f.parentFrame());
      expect(readerFrame).toBeDefined();
      expect(await readerFrame!.evaluate(() => location.href)).not.toContain(
        token,
      );
      expect(
        await readerFrame!.evaluate(() => document.referrer),
      ).not.toContain(token);
      await page.goto(`${base}/s/${site.slug}/edit?share=${token}`, {
        waitUntil: "networkidle0",
      });
      await page.waitForSelector("iframe");
      await page.waitForFunction(() => {
        const frames = document.querySelectorAll("iframe");
        return frames.length > 0;
      });
      const frame = page.frames().find((f) => f.parentFrame());
      expect(frame).toBeDefined();
      await frame!.waitForFunction(() => {
        const image = document.querySelector("img");
        return image?.complete && image.naturalWidth > 0;
      });
      await page.screenshot({
        path: "test-results/rbac-editor.png",
        fullPage: true,
      });
      expect(await frame!.$eval("h1", (e) => e.textContent)).toBe(
        "Shared editing",
      );
      expect(
        await page.$eval("iframe", (el) => el.getAttribute("sandbox")),
      ).not.toContain("allow-same-origin");
      expect(
        (await api(`/api/sites/${site.slug}`, editor.cookie, "DELETE")).status,
      ).toBe(403);
      expect(
        (
          await api(
            `/api/sites/${site.slug}/shares/${share.share.id}`,
            owner.cookie,
            "DELETE",
          )
        ).status,
      ).toBe(200);
      await page.reload({ waitUntil: "networkidle0" });
      expect(await page.$("iframe")).toBeNull();
      await context.close();
    });
    it.each(["tenant", "login"] as const)("loads CSS, scripts and images for a %s-only reader inside the sandbox", async (audience) => {
      const owner = await actor(), reader = await actor();
      if (audience === "login") {
        const tenant = createId("tenant");
        await rbacQuery("INSERT INTO tenants(id,name) VALUES($1,'Other')", [tenant]);
        await rbacQuery("DELETE FROM tenant_members WHERE user_id=$1", [reader.user.id]);
        await rbacQuery("INSERT INTO tenant_members(tenant_id,user_id) VALUES($1,$2)", [tenant, reader.user.id]);
      }
      const created = await api("/api/sites", owner.cookie, "POST", { mode: "folder", files: [
        { path: "index.html", content: '<html><head><title>Main access assets</title><link rel="stylesheet" href="style.css"></head><body><h1>Shared resources</h1><img src="image.svg"><script src="app.js"></script></body></html>' },
        { path: "style.css", content: 'body { color: rgb(12, 34, 56); }' },
        { path: "app.js", content: 'document.body.dataset.scriptLoaded = "yes";' },
        { path: "image.svg", content: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="red"/></svg>' },
      ] });
      expect(created.status).toBe(200);
      const { slug } = await created.json();
      async function setScope(enabled: boolean) {
        const input = { folderId: null, enabled, policy: { audience, comments: true } };
        const preview = await api("/api/me/sharing/scopes", owner.cookie, "POST", input);
        expect(preview.status).toBe(200);
        const result = await api("/api/me/sharing/scopes", owner.cookie, "POST", { ...input, confirmation: (await preview.json()).confirmation });
        expect(result.status).toBe(200);
      }
      // Restore to private when this scope is stopped, regardless of deployment defaults.
      expect((await api("/api/me/sharing/preferences", owner.cookie, "PUT", { tenantId: "init", policy: { audience: "private", comments: false } })).status).toBe(200);
      await setScope(true);
      const site = (await (await import("@/lib/db")).getSiteBySlug(slug))!;
      expect(await (await import("@/lib/rbac-access")).accountSiteRole(site, { userId: reader.user.id })).toBeNull();
      const context = await browser.createBrowserContext();
      try {
        const [name, value] = reader.cookie.split("=");
        await context.setCookie({ name, value, domain: new URL(base!).hostname, path: "/" });
        const page = await context.newPage();
        await page.goto(`${base}/s/${slug}?lang=en`, { waitUntil: "domcontentloaded" });
        await page.waitForSelector('iframe[src*="/api/preview/"]');
        const frame = await page.waitForFrame(frame => Boolean(frame.parentFrame()) && frame.url().includes("/api/preview/"));
        expect(frame).toBeDefined();
        await frame!.waitForFunction(() => document.body.dataset.scriptLoaded === "yes"
          && getComputedStyle(document.body).color === "rgb(12, 34, 56)"
          && document.querySelector("img")?.naturalWidth === 8);
        const asset = await frame!.evaluate(() => new URL("style.css", document.baseURI).href);
        expect(asset).toContain("~v3.");
        // Fetch outside the browser: the resource key must work without a session cookie.
        expect((await fetch(asset)).status).toBe(200);
        await setScope(false);
        expect((await fetch(asset)).status).toBe(404);
      } finally { await context.close(); }
    });

    it("rotates the preview key from desktop and mobile administration", async () => {
      const context = await browser.createBrowserContext();
      const page = await context.newPage();
      await page.setExtraHTTPHeaders({ "accept-language": "en-US", authorization: `Bearer ${process.env.RBAC_E2E_ADMIN_TOKEN}` });
      const { previewSecret } = await import("@/lib/preview-secret");
      const initial = await previewSecret();
      const owner = await actor();
      const uploaded = await api("/api/sites", owner.cookie, "POST", { mode: "paste", html: "<html>Shared key acceptance</html>" });
      expect(uploaded.status).toBe(200);
      const created = await uploaded.json();
      expect((await api(`/api/sites/${created.slug}/sharing`, owner.cookie, "PUT", { visibility: "private" })).status).toBe(200);
      const { getSiteBySlug } = await import("@/lib/db");
      const { mintScopedPreviewKey } = await import("@/lib/preview-key");
      const site = (await getSiteBySlug(created.slug))!;
      const grant = { versionId: site.currentVersionId, userId: owner.user.id, sessionId: owner.session.id, shareId: null, anonOwnerHash: null, fingerprint: "" };
      // This test worker and the production server are separate processes sharing only Postgres.
      const oldKey = await mintScopedPreviewKey(site, grant);
      const oldUrl = `${base}/api/preview/${site.slug}~${oldKey}/`;
      expect((await fetch(oldUrl)).status).toBe(200);
      for (const width of [1200, 390]) {
        await page.setViewport({ width, height: 900 });
        await page.goto(`${base}/admin/settings`, { waitUntil: "networkidle0" });
        await page.waitForSelector("#preview-key-heading");
        expect(await page.content()).not.toContain(initial.secret);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      }
      const previousRetention = await page.$eval("#set-auditRetentionDays", el => (el as HTMLInputElement).value);
      const nextRetention = previousRetention === "90" ? "91" : "90";
      await page.locator("#set-auditRetentionDays").fill(nextRetention);
      const savedRetention = page.waitForResponse(r => r.url().endsWith("/api/admin/settings") && r.request().method() === "PUT");
      await page.locator('button::-p-text(Save changes)').click();
      expect((await savedRetention).status()).toBe(200);
      await page.reload({ waitUntil: "networkidle0" });
      expect(await page.$eval("#set-auditRetentionDays", el => (el as HTMLInputElement).value)).toBe(nextRetention);
      await page.locator('button::-p-text(Rotate preview key)').click();
      const response = page.waitForResponse(r => r.url().endsWith("/api/admin/preview-key") && r.request().method() === "POST");
      await page.locator('button::-p-text(Confirm rotation)').click();
      expect((await response).status()).toBe(200);
      await page.waitForFunction(() => document.body.textContent?.includes("Preview key rotated."));
      expect((await previewSecret()).revision).not.toBe(initial.revision);
      expect((await fetch(oldUrl)).status).toBe(404);
      const nextKey = await mintScopedPreviewKey(site, grant);
      expect((await fetch(`${base}/api/preview/${site.slug}~${nextKey}/`)).status).toBe(200);
      await page.screenshot({ path: "test-results/preview-key-settings.png", fullPage: true });
      await context.close();
    });
    it("renames from a fresh browser using owner/admin permissions without local tokens", async () => {
      const owner = await actor(), manager = await actor(), editor = await actor();
      const created = await (await api("/api/sites",owner.cookie,"POST",{mode:"paste",html:"<html><title>Private rename acceptance</title></html>"})).json();
      expect(created).not.toHaveProperty("editToken");
      await api(`/api/sites/${created.slug}/sharing`,owner.cookie,"PUT",{visibility:"private"});
      const {siteId:resourceId} = await (await api(`/api/sites/${created.slug}/sharing`,owner.cookie)).json();
      expect((await api("/api/authorization/bindings",owner.cookie,"POST",{resource:{type:"site",id:resourceId},subject:{type:"user",id:manager.user.id},roleId:"site-admin"})).status).toBe(200);
      expect((await api("/api/authorization/bindings",owner.cookie,"POST",{resource:{type:"site",id:resourceId},subject:{type:"user",id:editor.user.id},roleId:"editor"})).status).toBe(200);
      const denied = await fetch(`${base}/s/${created.slug}/edit`);
      expect(await denied.text()).not.toContain("Private rename acceptance");
      for (const [person,canRename,label] of [[owner,true,"owner"],[manager,true,"admin"],[editor,false,"editor"]] as const) {
        const context = await browser.createBrowserContext();
        const [name,value] = person.cookie.split("=");
        await context.setCookie({name,value,domain:new URL(base!).hostname,path:"/"});
        const page = await context.newPage();
        await page.setViewport({width:1440,height:900});
        await page.setExtraHTTPHeaders({"accept-language":"en-US"});
        await page.goto(`${base}/s/${created.slug}`,{waitUntil:"domcontentloaded"});
        await page.waitForSelector(".header-title");
        expect(await page.evaluate(slug=>localStorage.getItem(`sites:editToken:${slug}`),created.slug)).toBeNull();
        expect(await page.evaluate(slug=>localStorage.getItem(`sites:sharedToken:${slug}`),created.slug)).toBeNull();
        if(canRename) {
          await page.waitForSelector('button[title="Click to rename"]');
          await page.locator('button[title="Click to rename"]').click();
          await page.waitForSelector('input[aria-label="Site title"]');
          await page.$eval('input[aria-label="Site title"]', el=>(el as HTMLInputElement).select());
          await page.type('input[aria-label="Site title"]',`Renamed by ${label}`);
          const saved = page.waitForResponse(r=>r.url().endsWith(`/api/sites/${created.slug}`) && r.request().method()==="PATCH");
          await page.keyboard.press("Enter");
          expect((await saved).status()).toBe(200);
          await page.reload({waitUntil:"domcontentloaded"});
          await page.waitForFunction(title => document.querySelector(".header-title")?.textContent === title, {}, `Renamed by ${label}`);
          expect(await page.$eval('.header-title',el=>el.textContent)).toBe(`Renamed by ${label}`);
        } else {
          expect(await page.$('button[title="Click to rename"]')).toBeNull();
          expect((await api(`/api/sites/${created.slug}`,person.cookie,"PATCH",{title:"Denied"})).status).toBe(403);
        }
        await page.screenshot({path:`test-results/rbac-title-${label}.png`});
        await context.close();
      }
    });
    it.each(["list", "grid"])("exchanges a stored anonymous receipt when opening Share from the %s view and the artifact", async (view) => {
      const created = await (await api("/api/sites", "", "POST", {mode:"paste",html:"<html><title>Anonymous navigation</title></html>"})).json();
      const context = await browser.createBrowserContext();
      try {
        const page = await context.newPage();
        await page.setViewport({width:1440,height:900});
        await page.setExtraHTTPHeaders({"accept-language":"en-US"});
        await page.goto(base!, {waitUntil:"domcontentloaded"});
        await page.evaluate(({slug,editToken}) => localStorage.setItem(`sites:editToken:${slug}`,editToken),created);
        await page.goto(`${base}/me`, {waitUntil:"networkidle0"});
        const selector = `a[href="/s/${created.slug}"]:not([aria-hidden])`;
        await page.waitForSelector(selector);
        if (view === "grid") await page.click('button[aria-label="Grid view"]');
        expect((await context.cookies()).some(c => c.name.endsWith("ah_edit"))).toBe(false);
        // No matching creator or receipt cookie exists. Listing must not mint one for every artifact.
        let attempts = 0;
        let heldExchange: HTTPRequest | undefined;
        const sharingResponses: number[] = [];
        await page.setRequestInterception(true);
        page.on("request", request => {
          if (request.url().endsWith(`/api/sites/${created.slug}/permissions`) && request.method() === "POST") {
            attempts++;
            if (attempts === 1) { heldExchange = request; return; }
            if (attempts === 2) { void request.abort("failed"); return; }
          }
          void request.continue();
        });
        page.on("response", response => {
          if (response.request().method() === "GET" && ["sharing", "main-sharing"].some(path => new URL(response.url()).pathname.endsWith(`/api/sites/${created.slug}/${path}`))) sharingResponses.push(response.status());
        });
        const trigger = view === "list" ? `.site-row[data-slug="${created.slug}"] .row-more` : '.artifact-card button[aria-haspopup="menu"]';
        await page.waitForSelector(trigger);
        await page.click(trigger);
        await page.waitForFunction(() => [...document.querySelectorAll('[role="menu"]:not([hidden]) [role="menuitem"]')].some(el => el.textContent?.trim() === "Share"));
        const exchangeStarted = page.waitForRequest(request => request.url().endsWith(`/api/sites/${created.slug}/permissions`) && request.method() === "POST", { timeout: 5000 });
        await page.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('[role="menu"]:not([hidden]) button')].find(el => el.textContent?.trim() === "Share")!.click());
        await exchangeStarted;
        await page.waitForSelector('.directory-sharing-opening', { timeout: 5000 });
        expect(attempts).toBe(1);
        expect(await page.$('.sharing-dialog')).toBeNull();
        expect(sharingResponses).toEqual([]);
        // Repeated clicks cannot start a second exchange while the first is pending.
        await page.click(trigger);
        expect(await page.$eval('[role="menu"]:not([hidden]) button[aria-haspopup="dialog"]', el => (el as HTMLButtonElement).disabled)).toBe(true);
        await page.keyboard.press("Escape");
        await heldExchange!.respond({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "Temporary exchange failure" }) });
        await page.waitForSelector('.directory-sharing-error');
        expect(await page.$('.directory-sharing-opening')).toBeNull();
        expect(await page.$('.sharing-dialog')).toBeNull();
        expect((await context.cookies()).some(c => c.name.endsWith("ah_edit"))).toBe(false);
        // Both HTTP and network failures are recoverable from the directory.
        await page.click('.directory-sharing-error button');
        await page.waitForFunction(() => document.querySelector('.directory-sharing-error') && !document.querySelector('.directory-sharing-opening'));
        expect(attempts).toBe(2);
        expect(await page.$('.sharing-dialog')).toBeNull();
        await page.click('.directory-sharing-error button');
        await page.waitForSelector('.sharing-dialog:modal .sharing-copy-button:not([disabled])');
        expect(attempts).toBe(3);
        expect(sharingResponses.length).toBeGreaterThanOrEqual(2);
        expect(sharingResponses.every(status => status === 200)).toBe(true);
        expect(page.url()).toBe(`${base}/me`);
        expect((await context.cookies()).filter(c => c.name.endsWith("ah_edit"))).toHaveLength(1);
        const comments = await page.$eval('input[id$="-comments"]', el => (el as HTMLInputElement).checked);
        await page.click('input[id$="-comments"]');
        await page.waitForFunction(() => document.querySelector('.sharing-status')?.textContent === 'Sharing settings updated');
        const saved = await fetch(`${base}/api/sites/${created.slug}/main-sharing`, { headers: { "x-edit-token": created.editToken } });
        expect(saved.status).toBe(200);
        expect((await saved.json()).policy.comments).toBe(!comments);
        await page.waitForSelector('.sharing-dialog-head button[aria-label="Close"]:not([disabled])');
        await page.click('.sharing-dialog-head button[aria-label="Close"]');
        await page.waitForSelector('.sharing-dialog', { hidden: true });
        expect(await page.$eval(trigger, el => document.activeElement === el)).toBe(true);
        // Cookie eviction still leaves the existing artifact-opening path recoverable.
        await context.deleteCookie(...(await context.cookies()).filter(c => c.name.endsWith("ah_edit")));
        if (view === "grid") await page.click('button[aria-label="List view"]');
        const sharing = await fetch(`${base}/api/sites/${created.slug}/sharing`, {method:"PUT",headers:{"x-edit-token":created.editToken,"content-type":"application/json"},body:JSON.stringify({visibility:"private"})});
        expect(sharing.status).toBe(200);
        const exchanged = page.waitForResponse(r => r.url().endsWith(`/api/sites/${created.slug}/permissions`) && r.request().method() === "POST");
        await page.locator(selector).click();
        expect((await exchanged).status()).toBe(200);
        await page.waitForSelector('button[title="Click to rename"]').catch(async error => {
          await page.screenshot({path:"test-results/anonymous-navigation-failure.png"});
          throw new Error(`${String(error)}; url=${page.url()}; body=${(await page.$eval("body",el=>el.textContent))?.slice(0,500)}`);
        });
        expect(page.url()).toBe(`${base}/s/${created.slug}`);
        expect((await context.cookies()).filter(c => c.name.endsWith("ah_edit"))).toHaveLength(1);
      } finally { await context.close(); }
    });
    it("recovers and manages a known site using only an email administrator session", async () => {
      const administrator = await actor("sharing-admin@example.test"), recipient = await actor();
      const created = await (await api("/api/sites", "", "POST", { mode: "paste", html: "<title>Known site recovery</title><body>Private</body>" })).json();
      const [site] = await rbacQuery("SELECT id FROM sites WHERE slug=$1", [created.slug]);
      const context = await browser.createBrowserContext();
      const [name, value] = administrator.cookie.split("=");
      await context.setCookie({ name, value, domain: new URL(base!).hostname, path: "/" });
      const page = await context.newPage();
      await page.setViewport({ width: 390, height: 844 });
      await page.setExtraHTTPHeaders({ "accept-language": "en-US" });
      const catalogs: string[] = [], mutationIds: string[] = [];
      page.on("request", request => {
        const path = new URL(request.url()).pathname;
        if (path === "/api/admin/sites") catalogs.push(request.url());
        if (path.startsWith("/api/admin/sites/by-id/") && request.method() !== "GET") mutationIds.push(path.split("/")[5]);
      });
      const load = async (reference: string) => {
        await page.goto(`${base}/admin/site-actions`, { waitUntil: "networkidle0" });
        await page.type('.admin-known-site form label:first-of-type input', reference);
        await page.type('.admin-known-site form label:nth-of-type(2) input', 'Reported ownership recovery');
        await page.click('.admin-known-site form button');
        await page.waitForSelector('.admin-known-result');
      };
      const action = async (label: string, input: string) => {
        await page.$$eval('.admin-actions-row button', (buttons, text) => {
          const button = buttons.find(button => button.textContent === text) as HTMLButtonElement | undefined;
          if (!button) throw new Error(`Missing action: ${text}`);
          button.click();
        }, label);
        await page.waitForSelector('dialog[open]');
        if (label === 'Assign owner') {
          await page.type('dialog[open] input[type="email"]', input);
          await page.type('dialog[open] textarea', 'Verified ownership recovery #123');
        } else await page.type('dialog[open] textarea', input);
        await page.click('dialog[open] button[type="submit"]');
        await page.waitForFunction(() => !document.querySelector('dialog[open]'));
      };
      try {
        await load(`${base}/s/${created.slug}/docs/page.html`);
        await action('Assign owner', recipient.user.email!);
        expect((await rbacQuery("SELECT owner_id FROM sites WHERE id=$1", [String(site.id)]))[0].owner_id).toBe(recipient.user.id);
        expect((await rbacQuery("SELECT reason FROM admin_log WHERE target_id=$1 AND action='site.assign_owner'", [String(site.id)]))[0].reason).toBe(`Verified ownership recovery #123 Assigned owner: ${recipient.user.id}`);
        await action('Take down', 'Reported content');
        await action('Restore access', 'Report cleared');
        await action('Delete site', 'Recovery acceptance');
        const audit = await (await api('/api/admin/log', administrator.cookie)).json();
        const deletion = audit.entries.find((entry: { action: string; targetId: string }) => entry.action === 'site.delete' && entry.targetId === site.id);
        expect(deletion).toBeTruthy();
        await load(deletion.targetId);
        await page.screenshot({ path: 'test-results/admin-known-site-mobile.png' });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await action('Restore deleted site', 'Undo mistaken deletion');
        expect((await rbacQuery("SELECT deleted_at FROM sites WHERE id=$1", [String(site.id)]))[0].deleted_at).toBeNull();
        expect(catalogs).toEqual([]);
        expect(mutationIds).toEqual(Array(5).fill(site.id));
      } finally { await context.close(); }
    });

    it("views 200 scoped audit entries, audits exact reads and refreshes after maintenance", async () => {
      const administrator = await actor("sharing-admin@example.test");
      const { insertAdminLog } = await import("@/lib/db");
      const created = await (await api("/api/sites", "", "POST", { mode: "paste", html: "<title>Audit target</title><body>Known site</body>" })).json();
      const [{ id: foreignSite }] = await rbacQuery("SELECT id FROM sites WHERE slug=$1", [created.slug]);
      for (let index = 0; index < 205; index++) await insertAdminLog({ id: createId("adm"), actorKind: "system", actorUserId: null, action: "maintenance.sweep_uploads", targetKind: "system", targetId: "sweep-uploads", reason: `Audit browser ${index}`, ip: null, createdAt: Date.now() - 10000 + index });
      await insertAdminLog({ id: createId("adm"), actorKind: "token", actorUserId: null, action: "site.view", targetKind: "site", targetId: String(foreignSite), reason: "Reported target audit", ip: null, createdAt: Date.now() });
      const context = await browser.createBrowserContext();
      const [name, value] = administrator.cookie.split("=");
      await context.setCookie({ name, value, domain: new URL(base!).hostname, path: "/" });
      const page = await context.newPage();
      await page.setExtraHTTPHeaders({ "accept-language": "en-US" });
      const initialLog = page.waitForRequest(request => new URL(request.url()).pathname === "/api/admin/log");
      const logRequests: { target: string | null; reason: string | undefined }[] = [];
      await page.setRequestInterception(true);
      page.on("request", request => {
        const url = new URL(request.url());
        if (url.pathname === "/api/admin/log") {
          logRequests.push({ target: url.searchParams.get("target"), reason: request.headers()["x-management-reason"] });
          if (logRequests.length === 1) return;
        }
        void request.continue();
      });
      const runMaintenance = async (label: string, refresh = true) => {
        const refreshed = refresh ? page.waitForResponse(response => new URL(response.url()).pathname === "/api/admin/log") : null;
        const completed = page.waitForResponse(response => new URL(response.url()).pathname === "/api/admin/maintenance");
        await page.$$eval('.admin-actions-row button', (buttons, text) => {
          const button = buttons.find(button => button.textContent?.trim() === text) as HTMLButtonElement | undefined;
          if (!button) throw new Error(`Missing maintenance task: ${text}`);
          button.click();
        }, label);
        expect((await completed).status()).toBe(200);
        if (refreshed) expect((await refreshed).status()).toBe(200);
        await page.waitForSelector('.admin-table tbody tr');
        await page.waitForFunction(() => !document.querySelector('.admin-actions-row button:disabled'));
      };
      try {
        await page.goto(`${base}/admin/system`, { waitUntil: "domcontentloaded" });
        await page.waitForSelector('.admin-known-site ~ p[role="status"]', { timeout: 5000 });
        expect(await page.$eval('.admin-known-site ~ p[role="status"]', el => el.textContent)).toContain('Loading');
        expect(await page.$('.admin-table')).toBeNull();
        await (await initialLog).continue();
        await page.waitForSelector('.admin-table tbody tr');
        expect(await page.$$eval('.admin-table tbody tr', rows => rows.length)).toBe(200);
        expect(await page.$eval('.admin-table', el => el.textContent)).not.toContain(foreignSite);
        await runMaintenance('Sweep abandoned uploads');
        const [{ id: sweepId }] = await rbacQuery("SELECT id FROM admin_log WHERE actor_user_id=$1 AND action='maintenance.sweep_uploads' ORDER BY created_at DESC LIMIT 1", [administrator.user.id]);
        expect((await (await api('/api/admin/log?limit=200', administrator.cookie)).json()).entries[0].id).toBe(sweepId);
        expect(await page.$eval('.admin-table tbody tr:first-child', el => el.textContent)).not.toContain('Audit browser');
        await runMaintenance('Index search text of existing sites');
        expect(await page.$eval('.admin-table tbody tr:first-child', el => el.textContent)).toContain('Backfilled search text');
        await page.type('.admin-known-site label:first-of-type input', String(foreignSite));
        await page.type('.admin-known-site label:nth-of-type(2) input', 'Investigate reported activity');
        await page.click('.admin-known-site button');
        await page.waitForFunction(id => document.querySelector('.admin-table')?.textContent?.includes(id), {}, String(foreignSite));
        expect(await page.$$eval('.admin-table tbody tr', rows => rows.length)).toBe(1);
        expect(await page.$eval('.admin-table', el => el.textContent)).toContain('Reported target audit');
        // Maintenance must not replay a reason-bearing site read, including backfill.
        await page.type('.admin-known-site label:first-of-type input', '-draft');
        const readsBeforeMaintenance = logRequests.length;
        await runMaintenance('Sweep abandoned uploads', false);
        await runMaintenance('Index search text of existing sites', false);
        expect(logRequests).toHaveLength(readsBeforeMaintenance);
        expect(logRequests.at(-1)).toEqual({ target: foreignSite, reason: encodeURIComponent('Investigate reported activity') });
        expect(await page.$$eval('.admin-table tbody tr', rows => rows.length)).toBe(1);
        const reads = await rbacQuery("SELECT reason FROM rbac_audit WHERE target_id=$1 AND actor_id=$2 AND action='site.audit.read'", [String(foreignSite), administrator.user.id]);
        expect(reads).toEqual([{ reason: 'Investigate reported activity' }]);
        await page.screenshot({ path: 'test-results/admin-exact-audit.png', fullPage: true });
      } finally { await context.close(); }
    });

    it.each(["user", "system"] as const)("filters %s audit history without a site management reason", async kind => {
      const administrator = await actor("sharing-admin@example.test");
      const { insertAdminLog } = await import("@/lib/db");
      const target = kind === "user" ? administrator.user.id : "expire-anonymous";
      await insertAdminLog({ id: createId("adm"), actorKind: "token", actorUserId: null, action: kind === "user" ? "user.enable" : "maintenance.expire_anonymous", targetKind: kind, targetId: target, reason: "Reported event", ip: null, createdAt: Date.now() });
      const context = await browser.createBrowserContext();
      const [name, value] = administrator.cookie.split("=");
      await context.setCookie({ name, value, domain: new URL(base!).hostname, path: "/" });
      const page = await context.newPage();
      await page.setExtraHTTPHeaders({ "accept-language": "en-US" });
      try {
        await page.goto(`${base}/admin/system`, { waitUntil: "networkidle0" });
        await page.type('.admin-known-site label:first-of-type input', target);
        expect(await page.$eval('.admin-known-site label:nth-of-type(2) input', el => (el as HTMLInputElement).required)).toBe(false);
        const loaded = page.waitForResponse(response => new URL(response.url()).searchParams.get('target') === target);
        await page.click('.admin-known-site button');
        const response = await loaded;
        expect(response.status()).toBe(200);
        expect(response.request().headers()['x-management-reason']).toBeUndefined();
        await page.waitForFunction(() => document.querySelector('.admin-table')?.textContent?.includes('Reported event'));
        expect(await page.$$eval('.admin-table tbody tr', rows => rows.length)).toBe(1);
        expect(await rbacQuery("SELECT id FROM rbac_audit WHERE target_id=$1 AND action='site.audit.read'", [target])).toEqual([]);
      } finally { await context.close(); }
    });

    it("keeps dropdown authorization selected while editing an independent exact lookup", async () => {
      const administrator = await actor("sharing-admin@example.test");
      const created = await (await api("/api/sites", administrator.cookie, "POST", { mode: "paste", html: "<title>Dropdown authorization</title><body>Owned site</body>" })).json();
      const [{ id }] = await rbacQuery("SELECT id FROM sites WHERE slug=$1", [created.slug]);
      const context = await browser.createBrowserContext();
      const [name, value] = administrator.cookie.split("=");
      await context.setCookie({ name, value, domain: new URL(base!).hostname, path: "/" });
      const page = await context.newPage();
      await page.setExtraHTTPHeaders({ "accept-language": "en-US" });
      try {
        await page.goto(`${base}/admin/authorization`, { waitUntil: "networkidle0" });
        await page.select('.authorization-filters label:last-of-type select', String(id));
        await page.type('.authorization-reason input', 'Review owned site access');
        await page.click('.authorization-reason button');
        await page.waitForSelector('.authorization-panel');
        await page.type('.admin-known-site label:first-of-type input', `/s/${created.slug}`);
        expect(await page.$('.authorization-panel')).not.toBeNull();
        await page.type('.admin-known-site label:nth-of-type(2) input', 'Independent exact lookup');
        expect(await page.$('.authorization-panel')).not.toBeNull();
        expect(await page.$eval('.authorization-filters label:last-of-type select', el => (el as HTMLSelectElement).value)).toBe(id);
        await page.click('.admin-known-site button');
        await page.waitForSelector('.admin-known-site [role="status"]');
        await page.waitForSelector('.authorization-panel');
        await page.type('.admin-known-site label:nth-of-type(2) input', ' amended');
        expect(await page.$('.authorization-panel')).toBeNull();
        expect(await page.$eval('.authorization-filters label:last-of-type select', el => (el as HTMLSelectElement).value)).toBe('');
      } finally { await context.close(); }
    });

    it("manages global and individual grants in the authorization console", async () => {
      const owner=await actor(), member=await actor(), administrator=await actor("sharing-admin@example.test");
      const created=await (await api("/api/sites",owner.cookie,"POST",{mode:"paste",html:"<html><title>Grant console acceptance</title><body>Private</body></html>"})).json();
      await api(`/api/sites/${created.slug}/sharing`,owner.cookie,"PUT",{visibility:"private"});
      const context=await browser.createBrowserContext();
      const page=await context.newPage();
      const [adminCookieName, adminCookieValue] = administrator.cookie.split("=");
      await context.setCookie({ name: adminCookieName, value: adminCookieValue, domain: new URL(base!).hostname, path: "/" });
      await page.setExtraHTTPHeaders({"accept-language":"en-US"});
      await page.setViewport({width:1440,height:1000});
      await page.goto(`${base}/admin/authorization`,{waitUntil:"networkidle0"});
      await page.type('.admin-known-site label:first-of-type input', `${base}/s/${created.slug}`);
      await page.type('.admin-known-site label:nth-of-type(2) input', 'Acceptance: exercise role grants');
      await page.click('.admin-known-site button');
      await page.waitForSelector('.authorization-panel .authorization-heading button');
      await page.click('.authorization-panel .authorization-heading button');
      await page.waitForSelector('dialog[open]');
      await page.select('dialog[open] label:first-of-type select','everyone');
      await page.waitForFunction(()=>!!document.querySelector('dialog[open] option[value="commenter"]'));
      await page.select('dialog[open] label:last-of-type select','commenter');
      await page.screenshot({path:"test-results/authorization-drawer-desktop.png"});
      await page.click('dialog[open] button[type="submit"]');
      await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
      await page.waitForSelector('.authorization-list li');
      expect(await page.$eval('.authorization-list',el=>el.textContent)).toContain('Everyone (including other workspaces)');
      expect((await api(`/s/${created.slug}`,'')).status).toBe(200);
      await page.click('.authorization-list li button');
      await page.waitForSelector('dialog[open]');
      await page.waitForFunction(()=>!!document.querySelector('dialog[open] option[value="viewer"]'));
      await page.select('dialog[open] label:last-of-type select','viewer');
      await page.click('dialog[open] button[type="submit"]');
      await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
      await page.click('.authorization-list li button');
      await page.waitForSelector('dialog[open]');
      await page.click('dialog[open] .authorization-actions button[type="button"]:nth-child(2)');
      await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
      const denied = await api(`/s/${created.slug}?lang=en`, '');
      expect(denied.status).toBe(200);
      const deniedHtml = await denied.text();
      expect(deniedHtml).toContain("Access denied");
      expect(deniedHtml).not.toContain('<iframe');
      expect(deniedHtml).not.toContain("Grant console acceptance");
      expect((await api(`/api/preview/${created.slug}`, '')).status).toBe(404);
      await page.click('.authorization-panel .authorization-heading button');
      await page.type('dialog[open] input[placeholder="Name or email"]',member.user.email!);
      await page.waitForFunction(id=>!!document.querySelector(`dialog[open] input[type="radio"][value="${id}"]`),{},member.user.id);
      await page.click(`dialog[open] input[type="radio"][value="${member.user.id}"]`);
      await page.select('dialog[open] label:last-of-type select','viewer');
      await page.click('dialog[open] button[type="submit"]');
      await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
      await page.setViewport({width:390,height:844});
      await page.screenshot({path:"test-results/authorization-console-mobile.png",fullPage:true});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      expect((await api(`/s/${created.slug}`,member.cookie)).status).toBe(200);
      await context.close();
    });
    it("truncates share links without changing their copy or navigation targets in either locale", async () => {
      const owner = await actor();
      const created = await (await api("/api/sites", owner.cookie, "POST", {mode:"paste",html:"<html><title>Compact share link</title><body>Shared content</body></html>"})).json();
      const response = await api(`/api/sites/${created.slug}/shares`, owner.cookie, "POST", {policy:"public",mode:"comment",label:"Compact link"});
      expect(response.status).toBe(201);
      const share = await response.json();
      const selector = `#share-card-${share.share.id} .copy-field`;
      for (const locale of ["en", "zh-CN"]) {
        const context = await browser.createBrowserContext();
        try {
          const separator = owner.cookie.indexOf("=");
          const name = owner.cookie.slice(0, separator), value = owner.cookie.slice(separator + 1);
          await context.setCookie({name,value,domain:new URL(base!).hostname,path:"/"},{name:"ah_locale",value:locale,domain:new URL(base!).hostname,path:"/"});
          const page = await context.newPage();
          await page.setViewport({width:1440,height:1000});
          await page.goto(`${base}/s/${created.slug}`, {waitUntil:"domcontentloaded"});
          await page.waitForFunction(()=>performance.getEntriesByType('resource').some(entry=>entry.name.includes('/sharing?summary=1')));
          await page.waitForSelector('button[data-analytics-button="share"]');
          await page.click('button[data-analytics-button="share"]');
          await page.waitForSelector('.sharing-links-entry:not([disabled])');
          await page.click('.sharing-links-entry');
          await page.waitForSelector(`${selector} a`);
          await page.waitForFunction(() => document.getAnimations().every(animation => animation.playState !== "running"));
          expect(await page.$eval(`${selector} a`, e => ({href:(e as HTMLAnchorElement).href,title:e.getAttribute("title"),target:e.getAttribute("target"),text:e.textContent}))).toEqual({href:share.url,title:share.url,target:"_blank",text:share.url});
          for (const width of [1440,390,320]) {
            await page.setViewport({width,height:1000});
            const layout = await page.$eval(selector, row => {
              const link = row.querySelector("a")!, button = row.querySelector("button")!;
              const a = link.getBoundingClientRect(), b = button.getBoundingClientRect(), bounds = row.getBoundingClientRect();
              const style = getComputedStyle(link);
              return {nowrap:style.whiteSpace,ellipsis:style.textOverflow,truncated:link.scrollWidth>link.clientWidth,sameRow:Math.abs((a.top+a.bottom)/2-(b.top+b.bottom)/2)<2,contained:b.right<=bounds.right+1 && a.right<=b.left,noOverflow:document.documentElement.scrollWidth<=innerWidth};
            });
            expect(layout).toMatchObject({nowrap:"nowrap",ellipsis:"ellipsis",sameRow:true,contained:true,noOverflow:true});
            if (width <= 390) expect(layout.truncated).toBe(true);
          }
          await page.setViewport({width:390,height:844});
          await page.screenshot({path:`test-results/share-link-before-${locale}.png`,fullPage:true});
          await page.evaluate(() => Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async(value:string)=>{document.documentElement.dataset.copiedUrl=value;}}}));
          await page.click(`${selector} button`);
          expect(await page.evaluate(() => document.documentElement.dataset.copiedUrl)).toBe(share.url);
          // Copy completion also waits for the browser-wide education lock.
          await page.waitForFunction((selector, label) => document.querySelector(`${selector} button`)?.textContent?.includes(label), {}, selector, locale === "en" ? "Copied" : "已复制");
          const target = context.waitForTarget(t => t.type() === "page" && t.url() === share.url);
          await page.focus(`${selector} a`);
          await page.keyboard.press("Enter");
          const opened = await (await target).page();
          expect(opened!.url()).toBe(share.url);
          expect(new URL(page.url()).pathname).toBe(`/s/${created.slug}`);
          await opened!.close();
          await page.waitForFunction((selector, label) => document.querySelector(`${selector} button`)?.textContent?.includes(label), {}, selector, locale === "en" ? "Copy link" : "复制链接");
          await page.evaluate(() => Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async()=>{throw new Error("Clipboard denied");}}}));
          await page.click(`${selector} button`);
          await page.waitForSelector(`${selector} [role="status"]`);
          expect(await page.$eval(`${selector} [role="status"]`, e => e.textContent)).toBe(locale === "en" ? "Copy failed. Right-click or long-press the link to copy its address." : "复制失败，请右键或长按链接，选择复制链接地址。");
          expect(await page.$eval(selector, row => row.scrollWidth<=row.clientWidth)).toBe(true);
          await page.setViewport({width:390,height:844});
          await page.screenshot({path:`test-results/share-link-${locale}.png`,fullPage:true});
        } finally { await context.close(); }
      }
    }, 60000);
    it("saves visibility without retired edit-policy controls or fields", async () => {
      const owner = await actor();
      const created = await (await api("/api/sites",owner.cookie,"POST",{mode:"paste",html:"<html><title>Clean sharing</title></html>"})).json();
      expect((await api(`/api/sites/${created.slug}/main-sharing`,owner.cookie,"PUT",{action:"custom",policy:{audience:"anyone",comments:true}})).status).toBe(200);
      const context = await browser.createBrowserContext();
      const [name,value] = owner.cookie.split("=");
      await context.setCookie({name,value,domain:new URL(base!).hostname,path:"/"});
      const page = await context.newPage();
      await page.setViewport({width:1280,height:900});
      await page.setExtraHTTPHeaders({"accept-language":"en-US"});
      await page.goto(`${base}/s/${created.slug}`,{waitUntil:"domcontentloaded"});
      await page.waitForFunction(()=>performance.getEntriesByType('resource').some(entry=>entry.name.includes('/sharing?summary=1')));
      await page.waitForSelector('button[data-analytics-button="share"]');
      await page.click('button[data-analytics-button="share"]');
      await page.waitForSelector('.sharing-audiences input[type=radio]:not(:disabled)');
      expect(await page.$('#share-policy')).toBeNull();
      await chooseAudience(page, 'private');
      if (await page.$('.sharing-confirmation:modal')) await page.click('.sharing-confirmation footer button[type="submit"]');
      await page.waitForFunction(()=>document.querySelector('.sharing-status')?.textContent === 'Sharing settings updated');
      const saved = await (await api(`/api/sites/${created.slug}/sharing`,owner.cookie)).json();
      expect(saved.visibility).toBe('private');
      expect(saved).not.toHaveProperty('editPolicy');
      expect((await api(`/api/sites/${created.slug}/collaborators`,owner.cookie)).status).toBe(404);
      await page.screenshot({path:"test-results/authorization-cleanup-sharing.png",fullPage:true});
      await context.close();
    });
    it("renders tenant membership and role controls on desktop and mobile", async () => {
      const admin = await actor();
      await putTenantAdmin(rbacQuery,"init",admin.user.id,true,null);
      const context = await browser.createBrowserContext();
      const [name, value] = admin.cookie.split("=");
      await context.setCookie({
        name,
        value,
        domain: new URL(base!).hostname,
        path: "/",
      });
      const page = await context.newPage();
      await page.setExtraHTTPHeaders({ "accept-language": "en-US" });
      for (const width of [1200, 390]) {
        await page.setViewport({ width, height: 900 });
        await page.goto(`${base}/tenants`, { waitUntil: "networkidle0" });
        await page.waitForSelector('.hm-tabs [role="tab"]');
        await page.click('.hm-tabs [role="tab"]:first-child');
        await page.waitForSelector('input[aria-label="Existing user email"]');
        expect(await page.$eval("h1", (el) => el.textContent)).toBe(
          "Tenant settings",
        );
        expect(
          await page.$('select[aria-label="Tenant role"]'),
        ).not.toBeNull();
        await page.screenshot({
          path: `test-results/rbac-workspaces-${width}.png`,
          fullPage: true,
        });
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        ).toBe(true);
      }
      await page.goto(`${base}/authorization`,{waitUntil:"networkidle0"});
      await page.select('.authorization-filters label:first-child select','tenant');
      await page.waitForFunction(()=>!!document.querySelector('.authorization-filters label:last-child option[value="init"]'));
      await page.select('.authorization-filters label:last-child select','init');
      await page.type('input[placeholder="Why are you changing access?"]','Workspace administrator acceptance');
      await page.click('.authorization-reason button');
      await page.waitForSelector('.authorization-list li');
      expect(await page.$eval('h1',el=>el.textContent)).toBe('Authorization');
      await context.close();
    });
  },
);
