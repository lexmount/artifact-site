import type { PackageMeta } from "./package-contract";
import { packageLinkFile, selectedPackageFile } from "./package-links";

/** A package's default preview is derived from this version, never from another snapshot. */
export function packageHomepage(meta: Pick<PackageMeta, "files"> & Partial<Pick<PackageMeta, "directories">> | undefined): string | null {
  if (!meta) return null;
  const paths = meta.files.map(file => file.path).filter(path => packageLinkFile(path));
  let candidates = paths.filter(path => /^index\.html?$/i.test(path));
  if (!candidates.length) {
    // Unwrap exactly one directory only when it contains the whole package. Root
    // files, sibling directories (even empty ones), and deeper sites remain a directory.
    const wrapper = paths[0]?.split("/")[0];
    if (!wrapper || !paths.every(path => path.startsWith(`${wrapper}/`)) ||
        !(meta.directories ?? []).every(path => path === wrapper || path.startsWith(`${wrapper}/`))) return null;
    candidates = paths.filter(path => /^index\.html?$/i.test(path.slice(wrapper.length + 1)));
  }
  const rank = (path: string) => {
    path = path.split("/").pop()!;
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
