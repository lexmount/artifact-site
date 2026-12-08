"use client";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { packageFilePreviewUrl } from "@/lib/package-preview-url";
import { navigatePreviewFrame } from "@/lib/preview-frame-location";
import { FolderOpen } from "lucide-react";
import { appPath } from "@/lib/app-path";
import { packageLinkFile, withPackageFile } from "@/lib/package-links";
import { useT } from "@/components/locale-provider";

// A comment preview can reuse the same iframe across server-selected versions.
// Remember only its last selection so late reports from the previous document are ignored.
const frameSelections = new WeakMap<HTMLIFrameElement, string>();
const noFiles: readonly string[] = [];

type NavigationState =
  | { phase: "initial" }
  | { phase: "idle" }
  | { phase: "awaiting-load"; path: string | null }
  | { phase: "awaiting-report"; path: string | null };

// Let Next attach its routing state while retaining the viewer's return destination.
function viewerHistoryState() {
  return { artifactViewerReturn: history.state?.artifactViewerReturn, artifactReturnTo: history.state?.artifactReturnTo };
}

/** Location reports only select a sandboxed preview; they never grant access. */
export type PackageNavigationProps = {
  directoryUrl: string; versionId: string;
  /** Keep the directory escape available even before a file loads or if its preview fails. */
  initialFile?: string;
  /** Version-specific manifest paths, supplied only after the server's reader gate. */
  files?: readonly string[];
  frameRef?: RefObject<HTMLIFrameElement | null>;
  /** Standalone viewers own their address. Embedded cards never change their document URL. */
  syncLocation?: boolean;
  onLocation?: (file: string | null) => void;
};
export default function PackageNavigation(props: PackageNavigationProps) {
  // A new server-selected preview must not inherit file actions from the previous one.
  return <PackageNavigationState key={JSON.stringify([props.versionId, props.initialFile, props.directoryUrl])} {...props} />;
}

function PackageNavigationState({ directoryUrl, versionId, initialFile, files = noFiles, frameRef, syncLocation = false, onLocation }: PackageNavigationProps) {
  const t = useT();
  const nav = useRef<HTMLElement>(null);
  const filePaths = useMemo(() => new Set(files), [files]);
  // initial -> idle (first attachment) or awaiting-load (reused frame).
  // Host navigation -> awaiting-report for HTML/directory pages, awaiting-load otherwise.
  // Non-HTML resources have no bootstrap; their load must release the selection guard.
  // HTML keeps its matching-report guard against late messages from the previous document.
  // This ref survives effect restarts, so callbacks cannot clear a pending selection.
  const navigation = useRef<NavigationState>({ phase: "initial" });
  const [notice, setNotice] = useState(false);
  const [insideFile, setInsideFile] = useState(Boolean(initialFile));
  useEffect(() => {
    const wrap = nav.current?.closest(".fs-stage-wrap");
    const frame = () => frameRef?.current ?? wrap?.querySelector("iframe");
    const element = frame();
    const probe = () => frame()?.contentWindow?.postMessage({ type: "artifact:package-location-request" }, "*");
    const loaded = () => {
      if (navigation.current.phase === "awaiting-load") navigation.current = { phase: "idle" };
      probe();
    };
    const updateUrl = (path: string | null) => {
      const url = new URL(withPackageFile(location.href, path), location.origin);
      if (url.href !== location.href) history.replaceState(viewerHistoryState(), "", url);
    };
    const requestedFile = () => {
      const search = new URL(location.href).searchParams;
      if (!search.has("file")) return { path: search.get("view") === "files" ? null : initialFile ?? null, missing: false };
      const path = search.getAll("file").length === 1 ? packageLinkFile(search.get("file")) : null;
      const exists = path !== null && filePaths.has(path);
      return { path: exists ? path : null, missing: !exists };
    };
    const restore = () => {
      const { path, missing } = requestedFile();
      navigation.current = { phase: path && !/\.html?$/i.test(path) ? "awaiting-load" : "awaiting-report", path };
      setNotice(missing); setInsideFile(Boolean(path));
      onLocation?.(path);
      if (missing) updateUrl(null);
      const directory = new URL(appPath(directoryUrl), location.origin);
      const url = path ? packageFilePreviewUrl(directory, path) : directory;
      const iframe = frame();
      if (iframe) navigatePreviewFrame(iframe, url.href, true);
    };
    if (navigation.current.phase === "initial") {
      const selection = JSON.stringify([versionId, initialFile, directoryUrl]);
      const previous = element && frameSelections.get(element);
      navigation.current = syncLocation && previous !== undefined && previous !== selection
        ? { phase: "awaiting-load", path: initialFile ?? null }
        : { phase: "idle" };
      if (element) frameSelections.set(element, selection);
      onLocation?.(initialFile ?? null);
      if (syncLocation) {
        const { path, missing } = requestedFile();
        if (missing) {
          // The server already selected the directory. Show the explanation without
          // fetching the missing file or loading that directory a second time.
          setNotice(true);
          updateUrl(null);
        } else if (path !== (initialFile ?? null)) restore();
      }
    }
    if (syncLocation) window.addEventListener("popstate", restore);
    const receive = (event: MessageEvent) => {
      if (event.source !== frame()?.contentWindow || event.origin !== "null") return;
      if (versionId && event.data?.versionId !== versionId) return;
      if (event.data?.type !== "artifact:package-location") return;
      if (typeof event.data.directory === "boolean") {
        const path = typeof event.data.path === "string" ? packageLinkFile(event.data.path) : null;
        const nextPath = event.data.directory ? null : path;
        if (!event.data.directory && !nextPath) return;
        const state = navigation.current;
        if ((state.phase === "awaiting-load" || state.phase === "awaiting-report") && nextPath !== state.path) return;
        navigation.current = { phase: "idle" };
        setInsideFile(Boolean(nextPath));
        if (nextPath) setNotice(false);
        // The frame already added the joint-session history entry. Pushing another would
        // make Back visit each file twice. Never navigate/remount the frame in this callback.
        if (syncLocation) updateUrl(nextPath);
        onLocation?.(nextPath);
      }
    };
    window.addEventListener("message", receive);
    element?.addEventListener("load", loaded);
    probe();
    return () => { window.removeEventListener("popstate", restore); window.removeEventListener("message", receive); element?.removeEventListener("load", loaded); };
  }, [versionId, directoryUrl, frameRef, syncLocation, onLocation, initialFile, filePaths]);
  return <nav ref={nav} className="package-navigation" aria-label={t("File directory")} hidden={!insideFile && !notice}>
    {notice && <span role="status">{t("This file is unavailable. Showing the directory.")}</span>}
    <button className="btn sm ghost" title={t("View files")} aria-label={t("View files")} onClick={() => {
      const frame = frameRef?.current ?? nav.current?.closest(".fs-stage-wrap")?.querySelector("iframe");
      if (frame) {
        navigation.current = { phase: "awaiting-report", path: null };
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
