import { expect, it } from "vitest";
import { packageHomepage, initialPackageFile } from "@/lib/package-homepage";
import type { PackageMeta } from "@/lib/package-contract";
import { buildPackageDirectory } from "@/lib/package-directory";
import { packagePreviewPath } from "@/lib/package-preview-url";

const meta = (...paths: string[]): PackageMeta => ({ source: "folder", files: paths.map(path => ({ path, size: 1 })), directories: [], ignored: [] });

it("prefers a root HTML index deterministically without changing stored paths", () => {
  for (const paths of [
    ["index.htm", "INDEX.HTML", "index.html"],
    ["index.html", "INDEX.HTML", "index.htm"],
  ]) expect(packageHomepage(meta(...paths))).toBe("index.html");
  expect(packageHomepage(meta("index.htm", "INDEX.HTML"))).toBe("INDEX.HTML");
  expect(packageHomepage(meta("INDEX.HTM"))).toBe("INDEX.HTM");
  expect(packageHomepage(meta("Index.HTML", "INDEX.HTML"))).toBe(packageHomepage(meta("INDEX.HTML", "Index.HTML")));
});

it("opens one wrapper directory without guessing among sites or descending recursively", () => {
  expect(packageHomepage(meta("site/index.html", "site/assets/app.js"))).toBe("site/index.html");
  expect(packageHomepage(meta("site/INDEX.HTM", "site/index.html"))).toBe("site/index.html");
  expect(packageHomepage({ ...meta("site/index.html"), directories: ["site", "site/assets"] })).toBe("site/index.html");
  expect(packageHomepage({ ...meta("site/index.html"), directories: ["site", "empty"] })).toBeNull();
  expect(packageHomepage(meta("index.html", "site/index.html"))).toBe("index.html");
  for (const paths of [["site/dist/index.html"], ["one/index.html", "two/index.html"], ["site/index.html", "README.txt"], ["report.html"], ["notes.txt"], []]) {
    expect(packageHomepage(meta(...paths))).toBeNull();
  }
  expect(packageHomepage(undefined)).toBeNull();
});

it("respects an explicit file or directory and never substitutes for an invalid file", () => {
  const files = meta("index.html", "资料/报告.html");
  expect(initialPackageFile(files, undefined)).toBe("index.html");
  expect(initialPackageFile(files, undefined, "files")).toBeNull();
  expect(initialPackageFile(files, "资料/报告.html", "files")).toBe("资料/报告.html");
  for (const file of ["missing.html", "../index.html", "", ["index.html"], ".artifact-package/directory.html"]) {
    expect(initialPackageFile(files, file)).toBeNull();
  }
});

it("uses only the viewed version's manifest, including older packages", () => {
  expect(initialPackageFile(meta("index.htm"), undefined)).toBe("index.htm");
  expect(initialPackageFile(meta("notes.txt"), undefined)).toBeNull();
});

it("marks only the selected homepage and provides a directory-to-home link", () => {
  const directory = buildPackageDirectory(meta("INDEX.HTML", "index.htm", "nested/index.html").files, [], "Files");
  expect(directory).toContain('class="homepage-link" href="INDEX.HTML"');
  expect(directory.match(/class="homepage-label"/g)).toHaveLength(1);
  expect(buildPackageDirectory(meta("nested/index.html").files, [], "Files")).toContain('class="homepage-link" href="nested/index.html"');
  expect(buildPackageDirectory(meta("nested/index.html").files, ["empty"], "Files")).not.toContain('class="homepage-link"');
});

it("retains mount, grant, snapshot and resource query separation in initial previews", () => {
  const preview = new URL(packagePreviewPath("/mount/api/preview/work?share=token&v=old&__artifact_data=snapshot", "INDEX.HTML"), "https://x");
  expect(preview.pathname).toBe("/mount/api/preview/work/INDEX.HTML");
  expect(Object.fromEntries(preview.searchParams)).toEqual({__artifact_share:"token",__artifact_version:"old",__artifact_data:"snapshot"});
});

it("does not let form navigation context supply credentials, redirect origins or unsafe paths", async () => {
  const { packageViewQuery, withPackageFile } = await import("@/lib/package-links");
  expect(Object.fromEntries(packageViewQuery({ file: "../private", view: ["files"], presentation: "true", version: "x".repeat(200), returnTo: "https://evil.test", passcode: "ABC123", share: "secret" }))).toEqual({});
  expect(withPackageFile("/mount/s/work?version=old&presentation=1#top", null)).toBe("/mount/s/work?version=old&presentation=1&view=files#top");
  expect(withPackageFile("/s/work?view=files", "资料/report.html")).toBe("/s/work?file=%E8%B5%84%E6%96%99%2Freport.html");
});
