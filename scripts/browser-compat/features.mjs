// Which platform features are newer than the supported browser baseline, and how to spot them.
//
// Versions come from MDN's browser-compat-data (pinned exactly in package.json), never from
// memory: a feature is "above baseline" when Chrome or Safari added it after the versions in
// baseline.json, or has not shipped it at all.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const bcd = require("@mdn/browser-compat-data");
export const baseline = JSON.parse(readFileSync(new URL("./baseline.json", import.meta.url), "utf8"));
export const browsers = ["chrome", "safari"];

const release = version => version === true ? 0 : Number.parseFloat(String(version).replace("≤", ""));

/**
 * Earliest stable release that shipped the feature; Infinity when none has. BCD records a
 * behaviour change as one statement ending (`version_removed`) where the next begins, so an
 * ended statement only means "removed" when nothing picks up from it.
 */
export function addedIn(compat, browser) {
  const statements = [compat.support[browser] ?? []].flat()
    .filter(item => !item.flags && !item.prefix && !item.alternative_name && item.version_added && item.version_added !== "preview");
  const current = statements.filter(item => !item.version_removed);
  const continued = statements.filter(item => item.version_removed
    && current.some(next => release(next.version_added) <= release(item.version_removed)));
  const released = [...current, ...continued].map(item => release(item.version_added));
  return released.length ? Math.min(...released) : Infinity;
}

const versions = compat => Object.fromEntries(browsers.map(browser => [browser, addedIn(compat, browser)]));
const aboveBaseline = added => browsers.some(browser => added[browser] > baseline[browser]);
const shippedSomewhere = added => browsers.some(browser => Number.isFinite(added[browser]));

// Web APIs are listed by hand: BCD's `api` tree has thousands of interface members whose names
// cannot be told apart from application methods. These are the ones this codebase or its bundled
// dependencies have reached for; add a row when a new one shows up in review.
const webApis = [
  ["api.AbortSignal.any_static", /\bAbortSignal\.any\b/],
  ["api.AbortSignal.timeout_static", /\bAbortSignal\.timeout\b/],
  ["api.URL.parse_static", /\bURL\.parse\b/],
  ["api.URL.canParse_static", /\bURL\.canParse\b/],
  ["api.Scheduler.yield", /\bscheduler\.yield\b/],
  ["api.Scheduler.postTask", /\bscheduler\.postTask\b/],
  ["api.Window.requestIdleCallback", /\brequestIdleCallback\b/],
  ["api.LockManager", /\bnavigator\.locks\b/],
  ["api.structuredClone", /\bstructuredClone\(/],
  ["api.CompressionStream", /\bCompressionStream\b/],
  ["api.DecompressionStream", /\bDecompressionStream\b/],
  ["api.Crypto.randomUUID", /\bcrypto\.randomUUID\b/],
  ["api.Document.startViewTransition", /\.startViewTransition\(/],
  ["api.Element.checkVisibility", /\.checkVisibility\(/],
  ["api.Element.moveBefore", /\.moveBefore\(/],
  ["api.Element.setHTMLUnsafe", /\.setHTMLUnsafe\(/],
  ["api.Document.parseHTMLUnsafe_static", /\bDocument\.parseHTMLUnsafe\b/],
  ["api.HTMLElement.showPopover", /\.showPopover\(/],
  ["api.OffscreenCanvas", /\bnew OffscreenCanvas\b/],
  ["api.Window.showOpenFilePicker", /\bshowOpenFilePicker\b/],
  ["api.Window.showSaveFilePicker", /\bshowSaveFilePicker\b/],
  ["api.ReadableStream.from_static", /\bReadableStream\.from\b/],
  ["api.CloseWatcher", /\bnew CloseWatcher\b/],
  ["api.EyeDropper", /\bnew EyeDropper\b/],
  ["api.Highlight", /\bnew Highlight\b/],
  ["api.Document.caretPositionFromPoint", /\.caretPositionFromPoint\(/],
  ["api.Navigator.userActivation", /\bnavigator\.userActivation\b/],
  ["api.Performance.measureUserAgentSpecificMemory", /\.measureUserAgentSpecificMemory\(/],
  // An import map created by script is a second one whenever the page already declares one;
  // engines without multiple-import-map support ignore it and later imports fail to resolve.
  ["html.elements.script.type.importmap.multiple_import_maps", /\.type\s*=\s*["']importmap["']/],
];

// Reported as warnings only: an unsupported declaration is dropped by the browser instead of
// throwing, so the rule is "must degrade to usable", which a pattern cannot judge.
const cssFeatures = [
  ["css.selectors.has", /:has\(/],
  ["css.types.color.color-mix", /\bcolor-mix\(/],
  ["css.types.color.light-dark", /\blight-dark\(/],
  ["css.types.color.oklch", /\boklch\(/],
  ["css.at-rules.container", /@container\b/],
  ["css.at-rules.starting-style", /@starting-style\b/],
  ["css.at-rules.scope", /@scope\b/],
  ["css.at-rules.property", /@property\b/],
  ["css.at-rules.view-transition", /@view-transition\b/],
  ["css.at-rules.position-try", /@position-try\b/],
  ["css.properties.interpolate-size", /\binterpolate-size\s*:/],
  ["css.properties.field-sizing", /\bfield-sizing\s*:/],
  ["css.properties.anchor-name", /\banchor-name\s*:/],
  ["css.properties.text-wrap.balance", /\btext-wrap\s*:\s*balance\b/],
  ["css.properties.text-wrap.pretty", /\btext-wrap\s*:\s*pretty\b/],
  ["css.properties.scrollbar-gutter", /\bscrollbar-gutter\s*:/],
  ["css.properties.overscroll-behavior", /\boverscroll-behavior\s*:/],
  ["css.types.length.viewport_percentage_units_dynamic", /\d(?:dvh|dvw|dvb|dvi)\b/],
  ["css.types.length.viewport_percentage_units_small", /\d(?:svh|svw)\b/],
];

function lookup(path) {
  const node = path.split(".").reduce((value, key) => value?.[key], bcd);
  if (!node?.__compat) throw new Error(`Unknown browser-compat-data path: ${path}`);
  return node.__compat;
}

function listed(rows, kind) {
  return rows.map(([id, pattern]) => ({ id, kind, pattern, added: versions(lookup(id)) })).filter(feature => aboveBaseline(feature.added));
}

// Instance methods whose names are distinctive enough to match as `.name(`. BCD does not say
// which members are static, and names such as `union`, `take`, `toArray` or `escape` are also
// ordinary library methods. Only match their explicit static or prototype forms.
const distinctiveMethods = new Set([
  "getOrInsert", "getOrInsertComputed", "toBase64", "toHex", "setFromBase64", "setFromHex",
  "isSubsetOf", "isSupersetOf", "isDisjointFrom", "symmetricDifference", "getFloat16", "setFloat16",
  "toTemporalInstant",
]);

/**
 * JavaScript built-ins are derived from BCD rather than listed, so a data bump surfaces new ones
 * without anyone remembering to add them.
 */
function builtins() {
  const member = /^[A-Za-z][A-Za-z0-9]*$/;
  const found = [];
  for (const [parent, node] of Object.entries(bcd.javascript.builtins)) {
    if (!node.__compat) continue;
    const parentAdded = versions(node.__compat);
    if (aboveBaseline(parentAdded)) {
      if (shippedSomewhere(parentAdded)) found.push({ id: `javascript.builtins.${parent}`, kind: "js", added: parentAdded, pattern: new RegExp(`\\b${parent}\\b(?!["'\`])`) });
      continue;
    }
    for (const [name, child] of Object.entries(node)) {
      if (name === parent || !child.__compat || !member.test(name)) continue;
      const added = versions(child.__compat);
      if (!aboveBaseline(added) || !shippedSomewhere(added)) continue;
      const alternatives = [`\\b${parent}\\.(?:prototype\\.)?${name}\\b`];
      if (distinctiveMethods.has(name)) alternatives.push(`\\.${name}\\(`);
      found.push({ id: `javascript.builtins.${parent}.${name}`, kind: "js", added, pattern: new RegExp(alternatives.join("|")) });
    }
  }
  return found;
}

export const jsFeatures = [...builtins(), ...listed(webApis, "js")];
export const cssWarnings = listed(cssFeatures, "css");

export function describeSupport(feature) {
  return browsers.map(browser => `${browser} ${Number.isFinite(feature.added[browser]) ? feature.added[browser] : "none"}`).join(", ");
}
