"use client";
import { useSearchParams } from "next/navigation";
import type { ComponentProps } from "react";
import { packageLinkFile, withPackageFile } from "@/lib/package-links";

/** Follow the trusted host URL, never an unvalidated iframe message. */
export default function PackageViewLink({ href, enabled, ...props }: ComponentProps<"a"> & { href: string; enabled: boolean }) {
  const search = useSearchParams();
  const file = packageLinkFile(search.get("file"));
  return <a {...props} href={enabled && (file || search.get("view") === "files") ? withPackageFile(href, file) : href}/>;
}
