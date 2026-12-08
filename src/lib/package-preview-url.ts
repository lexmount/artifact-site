import { safeRelativePath } from "./storage-path";

/** Preserve the directory's grant and snapshot when selecting an initial file server-side. */
export function packagePreviewPath(directory: string, file: string | null): string {
  if (!file) return directory;
  const url = packageFilePreviewUrl(new URL(directory, "https://preview.invalid"), file);
  return url.pathname + url.search;
}

/** Move platform entry controls into the reserved namespace before opening an explicit file. */
export function packageFilePreviewUrl(directory: URL, file: string): URL {
  const path = safeRelativePath(file, "package");
  const url = new URL(directory);
  url.pathname = url.pathname.replace(/\/?$/, "/") + path.split("/").map(encodeURIComponent).join("/");
  for (const [entry, explicit] of [["share", "__artifact_share"], ["v", "__artifact_version"], ["comment-image", "__artifact_image"], ["thumb", "__artifact_thumb"]]) {
    const value = url.searchParams.get(entry);
    if (value !== null && !url.searchParams.has(explicit)) url.searchParams.set(explicit, value);
    url.searchParams.delete(entry);
  }
  url.searchParams.delete("t");
  return url;
}
