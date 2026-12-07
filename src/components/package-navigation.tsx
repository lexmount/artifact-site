"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { packageFilePreviewUrl } from "@/lib/package-preview-url";
import { navigatePreviewFrame } from "@/lib/preview-frame-location";
import { FolderOpen } from "lucide-react";
import { appPath } from "@/lib/app-path";
import { packageLinkFile, withPackageFile } from "@/lib/package-links";
import { useT } from "@/components/locale-provider";

const frameSelections = new WeakMap<HTMLIFrameElement, string>();

// Let Next attach its routing state while retaining the viewer's return destination.
function viewerHistoryState() {
  return { artifactViewerReturn: history.state?.artifactViewerReturn, artifactReturnTo: history.state?.artifactReturnTo };
}

/** Location reports only select a sandboxed preview; they never grant access. */
export type PackageNavigationProps = {
  directoryUrl: string; versionId: string;
  /** Keep the directory escape available even before a file loads or if its preview fails. */
  initialFile?: string;
  frameRef?: RefObject<HTMLIFrameElement | null>;
  /** Standalone viewers own their address. Embedded cards never change their document URL. */
  syncLocation?: boolean;
  onLocation?: (file: string | null) => void;
};
export default function PackageNavigation(props: PackageNavigationProps) {
  // A new server-selected preview must not inherit file actions from the previous one.
  return <PackageNavigationState key={JSON.stringify([props.versionId, props.initialFile, props.directoryUrl])} {...props} />;
}

function PackageNavigationState({ directoryUrl, versionId, initialFile, frameRef, syncLocation = false, onLocation }: PackageNavigationProps) {
  const t = useT();
  const nav = useRef<HTMLElement>(null);
  const requestedLocation = useRef<string | null | undefined>(undefined);
  const initialGuardPending = useRef(false);
  const restorationPending = useRef(false);
  const restorationRequest = useRef<AbortController | null>(null);
  const initialReportPending = useRef(true);
  const [notice, setNotice] = useState(false);
  const [insideFile, setInsideFile] = useState(Boolean(initialFile));
  useEffect(() => {
    const wrap = nav.current?.closest(".fs-stage-wrap");
    const frame = () => frameRef?.current ?? wrap?.querySelector("iframe");
    const element = frame();
    if (initialReportPending.current) {
      initialReportPending.current = false;
      const selection = JSON.stringify([versionId, initialFile, directoryUrl]);
      const previous = element && frameSelections.get(element);
      // Guard a reused frame while its new src loads. A newly attached host may find
      // an already-redirected document, whose current location is authoritative.
      if (syncLocation) {
        if (previous !== undefined && previous !== selection) {
          requestedLocation.current = initialFile ?? null;
          initialGuardPending.current = true;
        }
        onLocation?.(initialFile ?? null);
      }
      if (element) frameSelections.set(element, selection);
    }
    const probe = () => frame()?.contentWindow?.postMessage({ type: "artifact:package-location-request" }, "*");
    const loaded = () => {
      if (initialGuardPending.current) { initialGuardPending.current = false; requestedLocation.current = undefined; }
      probe();
    };
    let currentPath: string | null = null;
    let generation = 0;
    const controller = new AbortController();
    const updateUrl = (path: string | null) => {
      const url = new URL(withPackageFile(location.href, path), location.origin);
      if (url.href !== location.href) history.replaceState(viewerHistoryState(), "", url);
    };
    const valid = packageLinkFile;
    const restore = async () => {
      const attempt = ++generation;
      restorationRequest.current?.abort();
      const request = new AbortController();
      restorationRequest.current = request;
      restorationPending.current = true;
      initialGuardPending.current = false;
      const search = new URL(location.href).searchParams;
      const requested = search.get("file");
      let path: string | null = null;
      if (search.has("file")) path = search.getAll("file").length === 1 ? valid(requested) : null;
      else if (search.get("view") !== "files") path = initialFile ?? null;
      requestedLocation.current = path;
      setNotice(false); setInsideFile(Boolean(path));
      onLocation?.(path);
      const directory = new URL(appPath(directoryUrl), location.origin);
      const url = path ? packageFilePreviewUrl(directory, path) : directory;
      let missing = search.has("file") && !path;
      if (path) {
        try {
          const response = await fetch(url, { method: "HEAD", signal: request.signal });
          missing = !response.ok;
        }
        catch { if (controller.signal.aborted || request.signal.aborted) return; missing = true; }
      }
      if (attempt !== generation || controller.signal.aborted || request.signal.aborted || requestedLocation.current !== path) return;
      restorationPending.current = false;
      setNotice(missing);
      if (missing) { url.href = new URL(appPath(directoryUrl), location.origin).href; requestedLocation.current = null; updateUrl(null); }
      const selected = missing ? null : path;
      setInsideFile(Boolean(selected));
      onLocation?.(selected);
      const iframe = frame();
      if (iframe) navigatePreviewFrame(iframe, url.href, true);
    };
    // Resume a cancelled HEAD request after permissions/callbacks change. A matching
    // server-selected src needs only the initial message guard, not another navigation.
    const search = new URL(location.href).searchParams;
    if (syncLocation && (restorationPending.current || (search.has("file") && search.get("file") !== initialFile))) void restore();
    if (syncLocation) window.addEventListener("popstate", restore);
    const receive = (event: MessageEvent) => {
      if (event.source !== frame()?.contentWindow || event.origin !== "null") return;
      if (versionId && event.data?.versionId !== versionId) return;
      if (event.data?.type !== "artifact:package-location") return;
      if (typeof event.data.directory === "boolean") {
        const path = typeof event.data.path === "string" ? packageLinkFile(event.data.path) : null;
        const nextPath = !event.data.directory && path ? valid(path) : null;
        if (!event.data.directory && !nextPath) return;
        if (requestedLocation.current !== undefined && nextPath !== requestedLocation.current) return;
        requestedLocation.current = undefined;
        initialGuardPending.current = false;
        restorationPending.current = false;
        currentPath = nextPath;
        setInsideFile(Boolean(currentPath));
        // The frame already added the joint-session history entry. Pushing another would
        // make Back visit each file twice. Never navigate/remount the frame in this callback.
        if (syncLocation) updateUrl(currentPath);
        onLocation?.(currentPath);
      }
    };
    window.addEventListener("message", receive);
    element?.addEventListener("load", loaded);
    probe();
    return () => { controller.abort(); restorationRequest.current?.abort(); generation++; window.removeEventListener("popstate", restore); window.removeEventListener("message", receive); element?.removeEventListener("load", loaded); };
  }, [versionId, directoryUrl, frameRef, syncLocation, onLocation, initialFile]);
  return <nav ref={nav} className="package-navigation" aria-label={t("File directory")} hidden={!insideFile && !notice}>
    {notice && <span role="status">{t("This file is unavailable. Showing the directory.")}</span>}
    <button className="btn sm ghost" title={t("View files")} aria-label={t("View files")} onClick={() => {
      const frame = frameRef?.current ?? nav.current?.closest(".fs-stage-wrap")?.querySelector("iframe");
      if (frame) {
        requestedLocation.current = null;
        initialGuardPending.current = false;
        restorationPending.current = false;
        restorationRequest.current?.abort();
        setNotice(false); setInsideFile(false);
        onLocation?.(null);
        if (syncLocation) {
          const destination = withPackageFile(location.href, null);
          if (destination !== location.pathname + location.search + location.hash) history.pushState(viewerHistoryState(), "", destination);
        }
        navigatePreviewFrame(frame, appPath(directoryUrl), syncLocation);
      }
    }}><FolderOpen size={14} aria-hidden="true" />{t("View files")}</button>
  </nav>;
}
