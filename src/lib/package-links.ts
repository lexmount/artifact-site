import { safeRelativePath } from "./storage-path";
import { PACKAGE_DIR, type PackageMeta } from "./package-contract";

/** A decoded, canonical uploaded path, never a system package artifact. */
export function packageLinkFile(input: unknown): string | null {
  if (typeof input !== "string") return null;
  try {
    const path = safeRelativePath(input, "package");
    return path === input && !path.split("/").some(part => part.toLowerCase() === PACKAGE_DIR) ? path : null;
  } catch { return null; }
}

/** Call only after the existing reader/version gate; the manifest is version-specific. */
export function selectedPackageFile(meta: PackageMeta | undefined, input: unknown): string | null {
  const path = packageLinkFile(input);
  return path && meta?.files.some(file => file.path === path) ? path : null;
}

/** Change only the file in a trusted viewer URL; keep version, snapshot and presentation scope. */
export function withPackageFile(href: string, file: string | null): string {
  if (file !== null && !packageLinkFile(file)) throw new Error("Invalid package file link");
  const url = new URL(href, "https://viewer.invalid");
  if (file) {
    url.searchParams.set("file", file);
    if (url.searchParams.get("view") === "files") url.searchParams.delete("view");
  } else {
    url.searchParams.delete("file");
    url.searchParams.set("view", "files");
  }
  return url.pathname + url.search + url.hash;
}

/** Only non-secret, same-viewer navigation controls may cross the passcode form. */
export function packageViewQuery(values: Record<string, unknown>): URLSearchParams {
  const query = new URLSearchParams();
  const file = packageLinkFile(values.file);
  if (file) query.set("file", file);
  if (values.view === "files") query.set("view", "files");
  if (typeof values.version === "string" && values.version.length < 200) query.set("version", values.version);
  if (values.presentation === "1") query.set("presentation", "1");
  return query;
}
