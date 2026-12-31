import type { Browser } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildPackageDirectory } from "@/lib/package-directory";

describe.skipIf(!process.env.E2E_CHROME)("package directory focus", () => {
  let browser: Browser;
  beforeAll(async () => {
    const { default: puppeteer } = await import("puppeteer-core");
    browser = await puppeteer.launch({ executablePath: process.env.E2E_CHROME, headless: true, args: process.env.CI ? ["--no-sandbox"] : [] });
  });
  afterAll(async () => { await browser?.close(); });

  it.each(["a.file-row", "li:nth-child(8) summary"])("keeps %s in view when the preview shrinks", async selector => {
    const page = await browser.newPage();
    try {
      const html = buildPackageDirectory([{ path: "report.html", size: 42 }],
        Array.from({ length: 8 }, (_, i) => `folder-${i}`), "Reports");
      await page.setContent('<button>Outside</button><iframe sandbox="allow-scripts" width="640" height="800"></iframe>');
      await page.$eval("iframe", (el, content) => { el.srcdoc = content; }, html);
      const frame = await page.waitForFrame(f => f.url() === "about:srcdoc");
      await frame.waitForSelector(selector);
      await frame.focus(selector);
      const bounds = () => frame.$eval(selector, el => {
        const { top, bottom } = el.getBoundingClientRect();
        return { focused: document.activeElement === el, visible: top >= 0 && bottom <= innerHeight, bottom };
      });
      expect((await bounds()).bottom).toBeGreaterThan(200);
      await page.$eval("iframe", el => { el.height = "200"; });
      await frame.waitForFunction(() => innerHeight === 200);
      await frame.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
      expect(await bounds()).toMatchObject({ focused: true, visible: true });

      await page.focus("button");
      const before = await frame.evaluate(() => scrollY);
      await page.$eval("iframe", el => { el.height = "150"; });
      await frame.waitForFunction(() => innerHeight === 150);
      await frame.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
      expect(await frame.evaluate(() => scrollY)).toBe(before);
      expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("BUTTON");
    } finally { await page.close(); }
  });
});
