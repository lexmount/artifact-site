import { BadRequestError } from "./errors";

export type StoragePathMode = "website" | "package";

export function safeRelativePath(input: string, mode: StoragePathMode = "website"): string {
  const normalized = input.normalize("NFC").replaceAll("\\", "/").replace(/^\.\//, "");
  if (!normalized || (mode === "package" && /^[a-z]:/i.test(normalized)) || normalized.startsWith("/") || /[\u0000-\u001f\u007f]/.test(normalized)) {
    throw new BadRequestError(`invalid relative path: ${input}`);
  }
  if (new TextEncoder().encode(normalized).length > 1024) throw new BadRequestError(`relative path is too long: ${input}`);
  const parts = normalized.split("/");
  if (parts.some((part) => {
    const lower = part.toLowerCase();
    return !part || part === "." || part === ".." || (mode === "website" && (lower === ".git" || lower === "node_modules")) || new TextEncoder().encode(part).length > 255;
  })) {
    throw new BadRequestError(`unsafe relative path: ${input}`);
  }
  return parts.join("/");
}
