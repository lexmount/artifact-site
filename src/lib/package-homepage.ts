import type { PackageMeta } from "./package-contract";
import { packageLinkFile, selectedPackageFile } from "./package-links";

/** A package's default preview is derived from this version, never from another snapshot. */
export function packageHomepage(meta: Pick<PackageMeta, "files"> | undefined): string | null {
  const candidates = meta?.files.map(file => file.path).filter(path => /^index\.html?$/i.test(path) && packageLinkFile(path)) ?? [];
  const rank = (path: string) => {
    if (path === "index.html") return 0;
    if (/\.html$/i.test(path)) return 1;
    if (path === "index.htm") return 2;
    return 3;
  };
  candidates.sort((a, b) => {
    const order = rank(a) - rank(b);
    if (order) return order;
    if (a < b) return -1;
    if (a > b) return 1;
    return 0;
  });
  return candidates[0] ?? null;
}

/** Explicit file links win; an intentional directory view survives refresh and history. */
export function initialPackageFile(meta: PackageMeta | undefined, file: unknown, view?: unknown): string | null {
  if (file !== undefined) return selectedPackageFile(meta, file);
  return view === "files" ? null : packageHomepage(meta);
}
