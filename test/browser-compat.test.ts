import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain ESM script without type declarations
import { loadAllowances, scan, serializedFunctionModules } from "../scripts/browser-compat/check.mjs";
// @ts-expect-error plain ESM script without type declarations
import { addedIn, baseline, cssWarnings, jsFeatures } from "../scripts/browser-compat/features.mjs";

type Feature = { id: string; pattern: RegExp; added: Record<string, number> };
type Hit = { file: string; feature: Feature; count: number };
const ids = (text: string) => (scan([{ file: "probe.js", text }], jsFeatures) as Hit[]).map(hit => hit.feature.id);

describe("browser baseline check", () => {
  it("reads the documented baseline", () => {
    expect(baseline).toEqual({ chrome: 133, safari: 17.4 });
  });

  it("flags the built-ins behind the Android WebView failure", () => {
    expect(ids("this.#cache.getOrInsertComputed(key, make)")).toEqual(expect.arrayContaining([
      "javascript.builtins.Map.getOrInsertComputed", "javascript.builtins.WeakMap.getOrInsertComputed"]));
    expect(ids("const total = Math.sumPrecise(values)")).toContain("javascript.builtins.Math.sumPrecise");
    expect(ids("await Promise.try(load)")).toContain("javascript.builtins.Promise.try");
    expect(ids("new Temporal.Duration()")).toContain("javascript.builtins.Temporal");
    expect(ids("scheduler.yield()")).toContain("api.Scheduler.yield");
  });

  it("flags the modern pdfjs-dist build that the vendoring script must not copy", () => {
    const modern = readFileSync(join(__dirname, "..", "node_modules", "pdfjs-dist", "build", "pdf.min.mjs"), "utf8");
    expect(ids(modern)).toEqual(expect.arrayContaining(["javascript.builtins.Map.getOrInsertComputed", "javascript.builtins.Promise.try"]));
  });

  it("accepts what the baseline already supports", () => {
    expect(ids("AbortSignal.any([a, b]); AbortSignal.timeout(50); Object.groupBy(list, key); URL.canParse(href); structuredClone(value); list.at(-1); list.toSorted()")).toEqual([]);
  });

  it("does not mistake library methods for same-named newer built-ins", () => {
    expect(ids("graph.nodes().union(other).intersection(more).difference(rest); stream.take(2).toArray(); _.escape(text); player.pause()")).toEqual([]);
    expect(ids("Iterator.prototype.take.call(source, 2)")).toContain("javascript.builtins.Iterator.take");
  });

  it("treats a behaviour change as continued support, and an unshipped feature as unsupported", () => {
    const support = (chrome: unknown) => ({ support: { chrome } });
    expect(addedIn(support([{ version_added: "124" }, { version_added: "103", version_removed: "124", partial_implementation: true }]), "chrome")).toBe(103);
    expect(addedIn(support({ version_added: "90", version_removed: "95" }), "chrome")).toBe(Infinity);
    expect(addedIn(support({ version_added: "130", flags: [{ type: "preference", name: "x" }] }), "chrome")).toBe(Infinity);
    expect(addedIn(support({ version_added: false }), "chrome")).toBe(Infinity);
    expect(addedIn(support({ version_added: "preview" }), "chrome")).toBe(Infinity);
    expect(addedIn({ support: {} }, "safari")).toBe(Infinity);
  });

  it("only lists features that really are above the baseline", () => {
    for (const feature of [...jsFeatures, ...cssWarnings] as Feature[]) {
      expect(feature.added.chrome > baseline.chrome || feature.added.safari > baseline.safari, feature.id).toBe(true);
    }
  });

  it("follows a stringified function to the module that declares it", () => {
    const root = join(__dirname, "..");
    const emitter = join(root, "src", "lib", "preview-navigation.ts");
    const text = readFileSync(emitter, "utf8");
    expect(serializedFunctionModules([{ path: emitter, text }]).has(emitter)).toBe(true);
    const imported = 'import { platformDestination as route } from "./preview-navigation"; route.toString();';
    const caller = join(root, "src", "lib", "preview-interaction.ts");
    expect(serializedFunctionModules([{ path: caller, text: imported }]).has(emitter)).toBe(true);
    expect(serializedFunctionModules([{ path: caller, text: "const text = url.href; text.toString();" }]).size).toBe(0);
  });

  it("requires every allowance to say why it is safe", () => {
    const allowances = loadAllowances() as { path: string; features: string[]; reason: string; note: string }[];
    const known = new Set((jsFeatures as Feature[]).map(feature => feature.id));
    for (const entry of allowances) {
      expect(entry.note.length, entry.path).toBeGreaterThan(20);
      for (const id of entry.features) expect(known.has(id), `${entry.path} → ${id}`).toBe(true);
    }
  });
});
