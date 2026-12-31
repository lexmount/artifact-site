// Fails when code shipped to browsers uses a JavaScript or Web API newer than the supported
// baseline (baseline.json) without an entry in allow.json saying why that is safe.
//
// Three things reach a reader's browser, and all three are scanned:
//   1. the vendored runtimes under public/vendor (built or copied by the sync/build scripts),
//   2. everything reachable from a "use client" module, third-party packages included,
//   3. server modules that emit inline <script> for the sandboxed preview, and the modules whose
//      functions those scripts are built from with `fn.toString()`.
// Next compiles syntax down but adds no API polyfills, and the vendored files are served as they
// are, so an unsupported call is a load-time crash in an embedded WebView.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { baseline, cssWarnings, describeSupport, jsFeatures } from "./features.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const allowPath = join(root, "scripts", "browser-compat", "allow.json");
const reasons = new Set(["polyfilled", "guarded", "not-browser"]);

function walk(directory, accept, found = []) {
  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) walk(path, accept, found);
    else if (accept(path)) found.push(path);
  }
  return found;
}
const rel = path => relative(root, path).split("\\").join("/");
const isSource = path => /\.(ts|tsx|mjs)$/.test(path) && !/\.(test|d)\.ts$/.test(path);

function vendoredBundles() {
  const directory = join(root, "public", "vendor");
  for (const file of ["pdf.min.mjs", "pdf.worker.min.mjs"]) {
    if (!existsSync(join(directory, "pdfjs", file))) throw new Error("Missing PDF.js runtime. Run npm run check:compat to sync it first.");
  }
  return walk(directory, path => /\.(js|mjs)$/.test(path)).map(path => ({ file: rel(path), text: readFileSync(path, "utf8") }));
}

/** One unminified bundle of every client module, split back into the modules it came from. */
async function clientModules() {
  const sources = walk(join(root, "src"), isSource);
  const entryPoints = sources.filter(path => /^\s*(?:\/\/[^\n]*\n|\/\*[\s\S]*?\*\/|\s)*["']use client["']/.test(readFileSync(path, "utf8")));
  const result = await build({
    entryPoints, bundle: true, write: false, outdir: "out", format: "esm", splitting: true, platform: "browser",
    target: "esnext", jsx: "automatic", logLevel: "silent", legalComments: "none", absWorkingDir: root,
    conditions: ["browser"], define: { "process.env.NODE_ENV": '"production"' },
    loader: { ".css": "empty", ".svg": "empty", ".png": "empty", ".webp": "empty", ".woff2": "empty", ".md": "text", ".node": "empty" },
    // Server-only imports behind a client boundary never reach the browser.
    external: ["node:*", "server-only", "next/headers", "next/server"],
  });
  const modules = new Map();
  for (const output of result.outputFiles) {
    let current = null;
    for (const line of output.text.split("\n")) {
      // esbuild prefixes each bundled module with a `// path` comment at column 0.
      const header = /^\/\/ ((?:src|node_modules)\/\S+)$/.exec(line);
      if (header) { current = header[1]; if (!modules.has(current)) modules.set(current, []); }
      else if (current) modules.get(current).push(line);
    }
  }
  return [...modules].map(([file, lines]) => ({ file: `client:${file}`, text: lines.join("\n") }));
}

function resolveImport(from, specifier) {
  const base = specifier.startsWith("@/") ? join(root, "src", specifier.slice(2)) : specifier.startsWith(".") ? join(dirname(from), specifier) : null;
  if (!base) return null;
  return [base, `${base}.ts`, `${base}.tsx`, `${base}.mjs`, join(base, "index.ts")].find(path => existsSync(path) && statSync(path).isFile()) ?? null;
}

/**
 * Modules holding a function that is stringified into a page (`${install.toString()}`): the
 * module that declares it, which is often not the one that writes the <script> tag.
 */
export function serializedFunctionModules(sources) {
  const modules = new Set();
  for (const { path, text } of sources) {
    for (const [, name] of text.matchAll(/\b([A-Za-z_$][\w$]*)\.toString\(\)/g)) {
      if (new RegExp(`\\bfunction\\s+${name.replace(/\$/g, "\\$")}\\b`).test(text)) modules.add(path);
      for (const [, names, specifier] of text.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/g)) {
        if (!names.split(",").some(item => item.trim().split(/\s+as\s+/).pop() === name)) continue;
        const target = resolveImport(path, specifier);
        if (target) modules.add(target);
      }
    }
  }
  return modules;
}

function inlineScriptSources() {
  const sources = walk(join(root, "src"), isSource).map(path => ({ path, text: readFileSync(path, "utf8") }));
  const serialized = serializedFunctionModules(sources);
  return sources
    .filter(source => !/^\s*["']use client["']/.test(source.text) && (/<script\b/.test(source.text) || serialized.has(source.path)))
    .map(source => ({ file: rel(source.path), text: source.text }));
}

export function scan(targets, features) {
  const hits = [];
  for (const target of targets) {
    for (const feature of features) {
      const pattern = new RegExp(feature.pattern.source, "g");
      const first = pattern.exec(target.text);
      if (!first) continue;
      let count = 1;
      while (pattern.exec(target.text)) count += 1;
      const start = Math.max(0, first.index - 30);
      hits.push({ file: target.file, feature, count, sample: target.text.slice(start, first.index + 50).replace(/\s+/g, " ") });
    }
  }
  return hits;
}

const glob = pattern => new RegExp(`^${pattern.split("*").map(part => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*")}$`);

export function loadAllowances() {
  const entries = JSON.parse(readFileSync(allowPath, "utf8"));
  for (const entry of entries) {
    if (!entry.path || !Array.isArray(entry.features) || !reasons.has(entry.reason) || !entry.note) {
      throw new Error(`allow.json: every entry needs path, features[], reason (${[...reasons].join("|")}) and note: ${JSON.stringify(entry)}`);
    }
  }
  return entries;
}

export async function check() {
  const allowances = loadAllowances().map(entry => ({ ...entry, match: glob(entry.path), used: new Set() }));
  const targets = [...vendoredBundles(), ...await clientModules(), ...inlineScriptSources()];
  const violations = [];
  for (const hit of scan(targets, jsFeatures)) {
    const allowance = allowances.find(entry => entry.match.test(hit.file) && entry.features.includes(hit.feature.id));
    if (allowance) allowance.used.add(hit.feature.id);
    else violations.push(hit);
  }
  const stale = allowances.flatMap(entry => entry.features.filter(id => !entry.used.has(id)).map(id => `${entry.path} → ${id}`));
  const styles = walk(join(root, "src"), path => /\.css$/.test(path)).map(path => ({ file: rel(path), text: readFileSync(path, "utf8") }));
  return { targets: targets.length, violations, stale, warnings: scan(styles, cssWarnings) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { targets, violations, stale, warnings } = await check();
  const label = `chrome ${baseline.chrome}, safari ${baseline.safari}`;
  if (warnings.length) {
    const byFeature = new Map();
    for (const hit of warnings) byFeature.set(hit.feature, [...(byFeature.get(hit.feature) ?? []), hit.file]);
    console.log(`[check-compat] CSS newer than the baseline (${label}); each must degrade to a usable page:`);
    for (const [feature, files] of byFeature) console.log(`  ${feature.id} (${describeSupport(feature)}) in ${files.length} file(s), e.g. ${files[0]}`);
  }
  for (const hit of violations) {
    console.error(`\n${hit.file}\n  ${hit.feature.id} (${describeSupport(hit.feature)}) ×${hit.count}\n  …${hit.sample}…`);
  }
  for (const entry of stale) console.error(`\nallow.json entry no longer matches anything, remove it: ${entry}`);
  if (violations.length || stale.length) {
    console.error(`\n[check-compat] ${violations.length} use(s) above the browser baseline (${label}), ${stale.length} stale allowance(s).`
      + "\nUse a polyfilled build, add a capability check with a fallback, or — if neither applies — record why in scripts/browser-compat/allow.json. See CONTRIBUTING.md, \"Browser support\".");
    process.exit(1);
  }
  console.log(`[check-compat] ${targets} browser-bound files are within the baseline (${label}).`);
}
