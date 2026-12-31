#!/usr/bin/env node
// Run node scripts/readme-banner.mjs with E2E_CHROME set to a Chrome executable.
// Both themes use the app icon and local fonts. The report illustrates the same correction as the review walkthrough.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const chromePath = process.env.E2E_CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const icon = `data:image/png;base64,${readFileSync(path.join(root, "src/app/icon.png")).toString("base64")}`;

const banner = (dark) => {
  const ink = dark ? "#f5f9ee" : "#122f2a";
  const paper = dark ? "#132e2a" : "#eff6e9";
  const accent = dark ? "#98caae" : "#397662";
  const contours = Array.from({ length: 23 }, (_, i) =>
    `<path transform="translate(${16*i} ${1.3*i})" d="M480 320 C360 152 688 196 544 -55"/>`
  ).join("");
  return `<!doctype html><meta charset="utf-8">
    <style>
      body { margin:0; background:transparent; font-family:"Helvetica Neue",Arial,sans-serif; }
      main { position:relative; overflow:hidden; width:1080px; height:240px; border-radius:24px; background:${paper}; color:${ink} }
      .name { position:absolute; left:58px; top:64px; display:flex; align-items:center; gap:10px; font-size:80px; font-weight:700; letter-spacing:-4.5px; line-height:1.12 }
      .name img { width:94px; margin-left:-12px; mix-blend-mode:${dark ? "screen" : "multiply"}; filter:${dark ? "invert(1)" : "none"} }
      .flow { position:absolute; top:169px; left:69px; display:flex; gap:19px; align-items:center; color:${accent}; font-size:21px; letter-spacing:0.6px; font-weight:500 }
      .flow span { font-weight:400; font-size:20px }
    </style>
    <main>
      <svg viewBox="0 0 1080 240" xmlns="http://www.w3.org/2000/svg">
        <g fill="none" stroke="${accent}" stroke-opacity=".16" stroke-width="1.2">${contours}</g>
        <g transform="rotate(-10 759 139)">
          <rect x="625" y="35" width="273" height="210" rx="14" fill="#7bb696" stroke="#0a423b" stroke-width="2"/>
          <rect x="638" y="48" width="247" height="181" rx="7" fill="#bfdfb8"/>
          <path d="M651 68h110m-110 13h78" stroke="#578c74" stroke-width="5" stroke-linecap="round"/>
        </g>
        <g transform="rotate(5 821 128)">
          <rect x="678" y="25" width="292" height="222" rx="14" fill="#0d4038"/>
          <rect x="674" y="19" width="292" height="222" rx="14" fill="#fffdf4" stroke="#103e37" stroke-width="2.5"/>
          <g fill="#123d36"><circle cx="692" cy="35" r="3"/><circle cx="703" cy="35" r="3"/><circle cx="714" cy="35" r="3"/></g>
          <rect x="687" y="49" width="266" height="113" rx="5" fill="#ffdf9f"/>
          <circle cx="858" cy="95" r="33" fill="#ff633b"/>
          <path fill="#6bb398" d="M687 119 749 81 773 93 815 66 880 122 927 90 953 109V162H687Z"/>
          <path fill="#fffae6" d="m776 91 39-25 32 28-21-8-9-9-9 9-4-5z"/>
          <path fill="#237863" d="M687 105 743 128 816 87 851 126 899 108 953 94V162H687Z"/>
          <path fill="#96cf9f" d="M687 126Q797 100 953 146V162H687Z"/>
          <path fill="#ffefbc" d="M825 124Q854 132 816 139T846 162H817Q763 145 811 137T825 124"/>
          <path fill="#0c4940" d="M687 109Q740 143 806 162H687ZM865 162Q910 145 953 111V162Z"/>
          <path d="M701 183h67m-67 12h43" stroke="#123e35" stroke-width="6" stroke-linecap="round"/>
          <path d="M701 210h78" stroke="#c0d7ca" stroke-width="5" stroke-linecap="round"/>
          ${[13,22,19,32,41,51].map((v,i)=>`<rect x="${821+i*22}" y="${219-v}" width="15" height="${v}" rx="3" fill="${i===5?"#ff633b":"#29806a"}"/>`).join("")}
        </g>
        <g transform="translate(879 39) rotate(-6)">
          <path d="M17 0h113q17 0 17 17v36q0 17-17 17H48L19 88V70Q0 70 0 53V17Q0 0 17 0Z" fill="#ff724a" stroke="#163933" stroke-width="2.5"/>
          <g fill="#102f29" font-size="30" font-weight="700" text-anchor="middle">
            <text x="35" y="45">42</text><text x="111" y="45">43</text>
          </g>
          <path d="M60 35h24m-9-9 9 9-9 9" fill="none" stroke="#102f29" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        </g>
        <g transform="translate(586 128) rotate(-6)">
          <rect width="97" height="72" rx="13" fill="#112f2a" stroke="#a6cbb0" stroke-width="2"/>
          <path d="m24 22 16 14-16 14m23-1h24" fill="none" stroke="#beefb7" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        </g>
      </svg>
      <div class="name"><img src="${icon}" alt="">artifact-site</div>
      <div class="flow">Publish <span>→</span> Review <span>→</span> Revise</div>
    </main>`;
};

const browser = await puppeteer.launch({ executablePath: chromePath, headless: true });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 240, deviceScaleFactor: 2 });
  for (const dark of [false, true]) {
    await page.setContent(banner(dark));
    await page.evaluate(() => document.fonts.ready);
    const file = dark ? "artifact-site-banner-dark.png" : "artifact-site-banner.png";
    writeFileSync(path.join(root, "docs/assets", file), await page.screenshot({ omitBackground: true }));
  }
} finally {
  await browser.close();
}
