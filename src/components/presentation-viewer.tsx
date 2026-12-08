"use client";
import Link from "next/link";
import { Minimize2 } from "lucide-react";
import { appPath } from "@/lib/app-path";
import { useT } from "@/components/locale-provider";
import { useRef, useState } from "react";
import PackageNavigation, { type PackageNavigationProps } from "./package-navigation";
import { withPackageFile } from "@/lib/package-links";
import PreviewNavigation from "@/components/preview-navigation";

/** A host shell keeps untrusted content inside the same sandbox as the normal viewer. */
export default function PresentationViewer({ src, title, returnTo, packageNavigation }: { src: string; title: string; returnTo: string; packageNavigation?: Pick<PackageNavigationProps, "directoryUrl" | "versionId" | "initialFile" | "files"> }) {
  const t = useT();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [file, setFile] = useState<string | null | undefined>(undefined);
  return <main className={`viewer-presentation${packageNavigation ? " viewer-presentation-package" : ""}`}>
    {packageNavigation && <PackageNavigation {...packageNavigation} frameRef={frameRef} syncLocation onLocation={setFile}/>}
    <iframe ref={frameRef} title={title} src={appPath(src)} sandbox={packageNavigation ? "allow-forms allow-modals allow-scripts allow-popups" : "allow-forms allow-modals allow-scripts allow-popups allow-downloads"} allow="fullscreen"/>
    <PreviewNavigation frameRef={frameRef} />
    <Link className="btn presentation-exit" href={file === undefined ? returnTo : withPackageFile(returnTo, file)}><Minimize2 size={14}/>{t("Exit presentation")}</Link>
  </main>;
}
