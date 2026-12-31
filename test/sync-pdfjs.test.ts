import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";

// The vendored PDF.js runtime is loaded by every published document page, including inside
// embedded WebViews that ship an older Chromium than the system browser.
// The modern pdfjs-dist build assumes built-ins those engines lack and fails at load with
// "getOrInsertComputed is not a function"; the legacy build bundles the polyfills.
//
// scripts/browser-compat/allow.json excuses these files from the baseline check on the grounds
// that each listed feature is polyfilled. This test is what makes that claim true: it removes
// every one of them and requires the file to put it back.
const root = join(__dirname, "..");
const vendored = (name: string) => pathToFileURL(join(root, "public", "vendor", "pdfjs", name)).href;
type Allowance = { path: string; features: string[]; reason: string };
const allowances: Allowance[] = JSON.parse(readFileSync(join(root, "scripts", "browser-compat", "allow.json"), "utf8"));
const polyfilled = (name: string) => allowances
  .filter(entry => entry.reason === "polyfilled" && entry.path === `public/vendor/pdfjs/${name}`)
  .flatMap(entry => entry.features);

// Runs in a child process: the probe deletes built-ins, which must not leak into the test runner.
// A BCD id such as javascript.builtins.Map.getOrInsertComputed or api.URL.parse_static names a
// member of a global or of its prototype; engines that never had it simply start without it.
const probe = `
const ids = process.argv.slice(2);
const owner = id => {
  const [parent, name] = id.replace(/^javascript\\.builtins\\.|^api\\./, "").replace(/_static$/, "").split(".");
  const target = globalThis[parent];
  if (target && name in target) return [target, name];
  if (target?.prototype && name in target.prototype) return [target.prototype, name];
  return [null, name];
};
for (const id of ids) { const [target, name] = owner(id); if (target) delete target[name]; }
const undeletable = ids.filter(id => owner(id)[0]);
globalThis.DOMMatrix ??= class {};
globalThis.Path2D ??= class {};
globalThis.ImageData ??= class {};
await import(process.argv[1]);
process.stdout.write(JSON.stringify({ undeletable, missing: ids.filter(id => !owner(id)[0]) }));
`;

describe("vendored PDF.js runtime", () => {
  beforeAll(() => {
    execFileSync(process.execPath, ["scripts/sync-pdfjs.mjs"], { cwd: root, stdio: "pipe" });
  });

  it.each(["pdf.min.mjs", "pdf.worker.min.mjs"])("%s polyfills every built-in it is excused for", name => {
    const features = polyfilled(name);
    expect(features).toEqual(expect.arrayContaining(["javascript.builtins.Map.getOrInsertComputed", "javascript.builtins.Math.sumPrecise"]));
    const out = execFileSync(process.execPath, ["--input-type=module", "-e", probe, vendored(name), ...features], { cwd: root, stdio: ["ignore", "pipe", "pipe"] });
    expect(JSON.parse(out.toString())).toEqual({ undeletable: [], missing: [] });
  });
});
