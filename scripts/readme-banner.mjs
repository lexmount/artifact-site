#!/usr/bin/env node
// Run node scripts/readme-banner.mjs with E2E_CHROME set to a Chrome executable.
// The screenshot is from the open-source viewer with the sample report in docs/examples/.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const chromePath = process.env.E2E_CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const png = file => `data:image/png;base64,${readFileSync(path.join(root, file)).toString("base64")}`;
const icon = png("src/app/icon.png");
const review = png("docs/assets/review-thread.png");

function banner(dark) {
  const ink = dark ? "#f6ffef" : "#122f2a";
  const accent = dark ? "#badeac" : "#375d50";
  const paper = dark ? "#0e302b" : "#eef6de";
  const lines = Array.from({length: 24}, (_, i) =>
    `<path transform="translate(${i * 12}, ${i * 3})" d="M105 378Q182 236 321 245T542 138T737 -122"/>`
  ).join("");
  return `<!doctype html><meta charset="utf-8">
    <style>
      body { margin:0; font-family:"Helvetica Neue",Arial,sans-serif }
      main { position:relative; overflow:hidden; width:1080px; height:284px; border-radius:24px; background:${paper}; color:${ink} }
      .name { position:absolute; left:45px; top:84px; display:flex; align-items:center; gap:7px; font-size:75px; font-weight:700; letter-spacing:-4px; line-height:1.1 }
      .name img { width:86px; mix-blend-mode:${dark ? "screen" : "multiply"}; filter:${dark ? "invert(1)" : "none"} }
      .flow { position:absolute; top:184px; left:60px; display:flex; gap:17px; color:${accent}; font-size:23px; font-weight:550 }
      .flow span { font-weight:400 }
      .viewer { position:absolute; width:448px; top:25px; right:42px; border:1px solid #103b2a33; border-radius:11px; box-shadow:0 10px 36px #12353030; transform:rotate(-2deg) }
      .revision { position:absolute; right:27px; bottom:20px; color:#102f25; background:#ffc58b; font-size:25px; font-weight:700; padding:11px 19px; border-radius:28px; border:2px solid #12362d }
    </style>
    <main>
      <svg viewBox="0 0 1080 284"><g fill="none" stroke="${accent}" opacity=".14">${lines}</g></svg>
      <div class="name"><img src="${icon}" alt="">artifact-site</div>
      <div class="flow">Publish <span>→</span> Review <span>→</span> Revise</div>
      <img class="viewer" src="${review}" alt="Feedback on the Trail Club report">
      <div class="revision">42 → 43</div>
    </main>`;
}

const browser = await puppeteer.launch({ executablePath: chromePath, headless: true });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 284, deviceScaleFactor: 2 });
  for (const dark of [false, true]) {
    await page.setContent(banner(dark));
    await page.evaluate(() => document.fonts.ready);
    const file = dark ? "artifact-site-banner-dark.png" : "artifact-site-banner.png";
    writeFileSync(path.join(root, "docs/assets", file), await page.screenshot({ omitBackground: true }));
  }
} finally {
  await browser.close();
}
