#!/usr/bin/env node
// Run node scripts/readme-banner.mjs with E2E_CHROME set to a Chrome executable.
// Capture the home page at 1240 × 746 in English and save it as docs/assets/home.png.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const chromePath = process.env.E2E_CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const png = file => `data:image/png;base64,${readFileSync(path.join(root, file)).toString("base64")}`;
const icon = png("src/app/icon.png");
const home = png("docs/assets/home.png");

function banner(dark) {
  const ink = dark ? "#f8f7fc" : "#18161e";
  const accent = dark ? "#c1b6ff" : "#6454b7";
  const paper = dark ? "#1d1b24" : "#f5f3fb";
  const contours = Array.from({ length: 24 }, (_, i) =>
    `<path transform="translate(${i * 9} ${i * 2})" d="M245 360C565 235 264 116 610 30S942 160 1090 -210"/>`
  ).join("");
  return `<!doctype html><meta charset="utf-8">
    <style>
      body { margin: 0; font-family: "Helvetica Neue", Arial, sans-serif }
      main { position: relative; overflow: hidden; width: 1080px; height: 308px; border-radius: 24px; background: ${paper}; color: ${ink} }
      .name { position: absolute; left: 51px; top: 86px; display: flex; align-items: center; gap: 4px; font-size: 74px; font-weight: 700; letter-spacing: -4px }
      .name img { width: 80px; filter: ${dark ? "invert(1)" : "none"}; mix-blend-mode: ${dark ? "screen" : "multiply"} }
      .flow { position: absolute; top: 187px; left: 62px; display: flex; gap: 16px; align-items: center; font-size: 25px; font-weight: 500; letter-spacing: -.4px }
      .flow span { font-weight: 400; color: ${accent} }
      .preview { position: absolute; width: 494px; right: 42px; top: 32px; border-radius: 14px; box-shadow: 0 9px 36px #20145326; border: 1px solid #8784943b }
    </style>
    <main>
      <svg viewBox="0 0 1080 308"><g fill="none" stroke="${accent}" opacity=".18">${contours}</g></svg>
      <div class="name"><img src="${icon}" alt="">artifact-site</div>
      <div class="flow">Publish <span>→</span> Review <span>→</span> Revise</div>
      <img class="preview" src="${home}" alt="Home page with upload and agent actions">
    </main>`;
}

const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: true,
  args: ["--disable-gpu", "--force-color-profile=srgb"],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 308, deviceScaleFactor: 2 });
  for (const dark of [false, true]) {
    await page.setContent(banner(dark));
    await page.evaluate(() => Promise.all([document.fonts.ready, ...Array.from(document.images, img => img.decode())]));
    const file = dark ? "artifact-site-banner-dark.png" : "artifact-site-banner.png";
    writeFileSync(path.join(root, "docs/assets", file), await page.screenshot({ omitBackground: true }));
  }
} finally {
  await browser.close();
}
