"use client";
import SiteDownload from "@/components/site-download";
import { appPath } from "@/lib/app-path";
import { siteFetch as fetch } from "@/lib/share-context";
import { useSitePermissions } from "@/lib/site-permissions";


import ImmersivePreview from "@/components/immersive-preview";
import PackageNavigation from "@/components/package-navigation";
import { packagePreviewPath } from "@/lib/package-preview-url";
import { withPackageFile } from "@/lib/package-links";
import PreviewNavigation from "@/components/preview-navigation";
import CommentWorkspace from "@/components/comments/anchored-workspace";


// Viewer chrome for /s/[slug]: the site runs FULL-SCREEN in a sandboxed iframe, and the chrome
// (inline-editable title · meta · copy-link · save-as-new-site · version history · sharing · edit · device toggle ·
// open-in-new) floats over it, revealed on demand. The iframe never gets allow-same-origin — the
// served HTML already carries its own sandbox CSP.
import { useCallback, useEffect, useLayoutEffect, useId, useRef, useState, useSyncExternalStore, type ComponentProps } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ViewerBackLink } from "@/components/viewer-navigation";
import { AUDIENCE_LABELS } from "@/lib/sharing-policy";
import VisibilityChip from "@/components/visibility-chip";
import Link from "next/link";
import ViewerBrand from "@/components/viewer-brand";
import type { Visibility } from "@/lib/types";
import { Pencil, ExternalLink, Monitor, Tablet, Smartphone, Copy, FileUp, Loader2, Share2, ChevronDown, ChevronUp, MousePointer2, MousePointerClick, Pin } from "lucide-react";
import { Dwell, hoverArmsReveal, leaveSchedulesHide, modeAutoHides, barModeStore, barPinnedStore } from "@/lib/bar-mode";
import OfficialVersion, { OFFICIAL_CHANGED } from "@/components/official-version";
import VersionUpload from "@/components/version-upload";
import Coachmark from "@/components/coachmark";
import { useLearnHint } from "@/lib/use-learn-hint";
import VersionHistory, { drawerHost } from "@/components/version-history";
import SharePanel from "@/components/share-panel";
import type { SitePermissions } from "@/lib/authz";
import AuthButton from "@/components/auth-button";
import LockedAction from "@/components/locked-action";
import MoreMenu from "@/components/more-menu";
import LoginGate, { type GateAction } from "@/components/login-gate";
import { useStoredToken, rememberEditToken } from "@/lib/edit-token";
import { ARTIFACT_REFRESH_EVENT } from "@/components/site-version-watcher";
import { useLocale, useT } from "@/components/locale-provider";
import { loginHref } from "@/lib/use-auth";
import { formatDate } from "@/lib/i18n";

// The bridge owns navigation after mount. Parent chrome updates must not overwrite its file URL.
function SnapshotFrame({ src, ...props }: ComponentProps<"iframe">) {
  const [initialSrc] = useState(src);
  return <iframe {...props} src={appPath(initialSrc)} />;
}

type Device = "desktop" | "tablet" | "mobile";
const DEVICES: { id: Device; label: string; icon: typeof Monitor }[] = [
  { id: "desktop", label: "Desktop", icon: Monitor },
  { id: "tablet", label: "Tablet", icon: Tablet },
  { id: "mobile", label: "Mobile", icon: Smartphone },
];

/** Wait a moment after the pointer leaves the action bar before hiding it — a bar that flickers at every hand twitch is worse than none. */
const HIDE_DELAY = 700;
/** Keep the action bar visible for a moment on landing: after going full-screen it is the only entry point, and the user has to learn where it lives. */
const INTRO_HOLD = 2600;

/**
 * Revealing the action bar on hover only holds for a real mouse.
 *
 * A tap on a touch screen synthesizes a whole run of mouse events: pointerenter → mousedown → mouseup → click. The old
 * implementation hung the reveal on enter, so a single tap first opened the bar, and the click right behind it already
 * read "open" and closed it again — on a phone the bar flashed and shrank back, requiring a second tap. Worse, once
 * expanded `.fs-hotzone` becomes display:none, so that click gets re-dispatched to whatever element slid in underneath,
 * which could turn the title straight into the rename input.
 *
 * The check has to live at the hover entry point and must not be pushed into revealBar: the handle (.fs-handle) also
 * calls revealBar on touch screens, and a blanket check there would kill the only entry point touch users have.
 */
export function isHoverPointer(pointerType: string): boolean {
  return pointerType === "mouse";
}

/**
 * The single criterion for auto-hide. An open drawer (version history / sharing settings) must also block it: drawers
 * are rendered by components inside the action bar, and as soon as focus lands on non-focusable text inside a drawer
 * (a version timestamp, the "No versions yet." line), or on the target=_blank "Preview this version" link,
 * onBlurCapture would wipe focusHeld and schedule a hide.
 */
export function shouldAutoHideBar(hold: { focusHeld: boolean; drawerOpen: boolean }): boolean {
  return !hold.focusHeld && !hold.drawerOpen;
}

/**
 * How drawer open/close affects the action bar. Only the "none → some / some → none" transitions move the bar: child
 * components report a false once on mount, and taking every report at face value would immediately schedule a 700ms
 * hide, cutting off the 2.6s intro hold on landing.
 */
export function drawerHoldEffect(before: number, after: number): "reveal" | "hide" | null {
  if ((before > 0) === (after > 0)) return null;
  return after > 0 ? "reveal" : "hide";
}

export default function SiteViewer(props: {
  collectionToken?: string;
  mainAudience?: import("@/lib/sharing-policy").SharingPolicy["audience"];
  siteId: string; versionId: string; filePath: string; packageMode?: boolean; packageFiles?: string[]; initialPackageFile?: string;
  viewedVersionId?: string; latestVersionId?: string; pinnedVersionId?: string; officialVersionId?: string | null;
  visibility: Visibility;
  permissions: SitePermissions;
  slug: string; title: string; kind: "single" | "folder" | "document"; published?: boolean;
  /** Non-null when an administrator took the site down: this viewer can still see it (owner, collaborator, admin) and is told why. */
  takenDownReason?: string | null;
  /** For the anonymous creator: when this unclaimed site will be removed. Null when owned, or when expiry is off. */
  expiresAt?: number | null;
  canSignIn?: boolean;
}) {
  const { slug, kind, published } = props;
  const permissions = useSitePermissions(slug, props.permissions)!;
  const router = useRouter();
  const t = useT();
  const locale = useLocale();
  const pinTipId = useId();
  const [pinTip, setPinTip] = useState<{ left: number; top: number } | null>(null);
  const showPinTip = (button: HTMLButtonElement) => {
    const rect = button.getBoundingClientRect();
    // 252px reserves the tooltip CSS max-width (240px) plus its 12px viewport inset.
    setPinTip({ left: Math.max(12, Math.min(rect.left, window.innerWidth - 252)), top: rect.bottom + 8 });
  };
  useEffect(() => {
    if (!pinTip) return;
    const hide = () => setPinTip(null);
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") hide(); };
    window.addEventListener("resize", hide);
    window.addEventListener("scroll", hide, true);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", hide);
      window.removeEventListener("scroll", hide, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [pinTip]);
  const [device, setDevice] = useState<Device>("desktop");
  const [commentSlot, setCommentSlot] = useState<HTMLSpanElement | null>(null);
  const [title, setTitle] = useState(props.title);
  const [officialVersion, setOfficialVersion] = useState(props.officialVersionId ?? null);
  const [previewVersion, setPreviewVersion] = useState<{ root: string; version: string | null }>({ root: props.versionId, version: null });
  const commentVersion = previewVersion.root === props.versionId ? previewVersion.version : null;
  const setCommentVersion = useCallback((version: string | null) => setPreviewVersion({ root: props.versionId, version }), [props.versionId]);
  const viewedVersion = commentVersion || props.versionId;
  const [packageFile, setPackageFile] = useState<string | null | undefined>(undefined);
  const selectedPackageFile = packageFile === undefined ? props.initialPackageFile ?? null : packageFile;
  const presentationVersion = commentVersion || props.pinnedVersionId;
  const presentationUrl = `/s/${slug}?presentation=1${presentationVersion ? `&version=${encodeURIComponent(presentationVersion)}` : ""}`;
  const [latestVersion, setLatestVersion] = useState(props.latestVersionId ?? props.viewedVersionId);
  const officialStatus = useCallback((official: string | null, latest: string | null) => { setOfficialVersion(official); if (latest) setLatestVersion(latest); }, []);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [hasCollapsed, setHasCollapsed] = useState(false);
  const learn = useLearnHint();
  const collapsedBefore = useRef(false);
  useLayoutEffect(() => { collapsedBefore.current = hasCollapsed; }, [hasCollapsed]);
  const [frameKey, setFrameKey] = useState(0); // bump to reload the preview after a rollback

  // Someone landed a new version while this page was open (see site-version-watcher): swap the
  // artifact frame in place. Deliberately NOT a page reload — the reader may be mid-conversation
  // with the assistant that produced this very change.
  const refreshFrame = useCallback(async (reloadSnapshot = true) => {
    if (props.pinnedVersionId) return;
    // Remount the known immutable snapshot even if metadata refresh fails or returns the same
    // version. Its comment scope stays fixed until the server supplies a new snapshot.
    if (reloadSnapshot) setFrameKey(key => key + 1);
    // Refresh the server-resolved version, file entry and comment scope together. Updating only
    // the iframe version here would leave new comments bound to the previous file or snapshot.
    router.refresh();
  }, [router, props.pinnedVersionId]);
  useEffect(() => {
    let pending = false;
    let reloadSnapshot = true;
    const onRefresh = (event: Event) => {
      reloadSnapshot = !(event instanceof CustomEvent && event.detail?.versionId);
      const automatic = event instanceof CustomEvent && event.detail?.automatic === true;
      // Background notifications stay quiet while deferred; a deliberate click may ask again.
      if ((pending && automatic) || !window.dispatchEvent(new CustomEvent("artifact:before-comment-scope-change", { cancelable: true, detail: { automatic } }))) {
        pending = true; event.preventDefault(); return;
      }
      pending = false;
      void refreshFrame(reloadSnapshot);
    };
    const draftCleared = () => { if (pending) { pending = false; void refreshFrame(reloadSnapshot); window.dispatchEvent(new Event("artifact:refresh-applied")); } };
    window.addEventListener("artifact:comment-draft-cleared", draftCleared);
    window.addEventListener(ARTIFACT_REFRESH_EVENT, onRefresh);
    return () => { window.removeEventListener(ARTIFACT_REFRESH_EVENT, onRefresh); window.removeEventListener("artifact:comment-draft-cleared", draftCleared); };
  }, [refreshFrame]);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(props.title);
  const [forking, setForking] = useState(false);

  // A local anonymous receipt is submitted to the server; it never enables UI actions by itself.
  const editToken = useStoredToken(slug);

  const [gate, setGate] = useState<GateAction | null>(null);

  // Document sites have no edit semantics (the wrapper page is generated, the original is binary), so the entry point is not drawn at all; the server refuses too (editSite).
  const canDownload = Boolean(permissions.canReadSource);
  const mayEdit = kind !== "document" && !props.packageMode && permissions.canEditContent;

  const titleInput = useRef<HTMLInputElement | null>(null);
  // Seed the toast from the ?published flag; the effect below auto-clears whatever is shown.
  // Publishing does not grant a new audience access; existing memberships remain valid.
  const [toast, setToast] = useState<string | null>(
    published
      ? (props.visibility === "private"
          ? t("Created · Private. Change access in Sharing when you are ready.")
          : t("Published · Copy the link under Sharing settings"))
      : null,
  );

  // ── Floating action bar ─────────────────────────────────────────────────────
  // Once full-screen, the iframe fills the viewport and the action bar can only float above it. The easiest way to
  // get this wrong: as soon as the mouse enters the iframe, the parent page stops receiving mousemove/mouseover
  // entirely (the child document swallows every event), so "show when the mouse reaches the top" cannot be built by
  // watching the mouse position on document. The fix is to always keep a strip of the parent page's own element
  // (.fs-chrome, only a dozen or so pixels tall when collapsed) on top of the iframe: a pointer moving up out of the
  // iframe is guaranteed to hit it first, so pointerenter fires normally on the parent; hiding likewise relies on its
  // pointerleave, never on any coordinate math.
  // (Only pointerType==="mouse" counts; touch goes through the hotzone/handle click below — see isHoverPointer.)
  // The hotzone is deliberately thin because it steals clicks from the same-height top strip of the artifact — the
  // artifact's own top bar must not be rendered unusable.
  const [barOpen, setBarOpen] = useState(true);
  /** Reveal-mode preference, living in localStorage. The server snapshot is always the default (manual); after hydration it switches to whatever this browser remembers. */
  const barMode = useSyncExternalStore(barModeStore.subscribe, barModeStore.getSnapshot, barModeStore.getServerSnapshot);
  const barPinned = useSyncExternalStore(barPinnedStore.subscribe, barPinnedStore.getSnapshot, barPinnedStore.getServerSnapshot);
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const chromeRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLElement | null>(null);
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const hideTimer = useRef<number | null>(null);
  /** While focus rests inside the action bar (keyboard users), every auto-hide must yield. */
  const focusHeld = useRef(false);
  /** The drawers currently open. Drawers are already portaled to body; this is the second safety net: the bar collapsing must not take them along. */
  const openDrawers = useRef<Set<string>>(new Set());

  const cancelHide = useCallback(() => {
    if (hideTimer.current !== null) { window.clearTimeout(hideTimer.current); hideTimer.current = null; }
  }, []);
  const scheduleHide = useCallback((delay: number = HIDE_DELAY) => {
    cancelHide();
    hideTimer.current = window.setTimeout(() => {
      hideTimer.current = null;
      if (barPinnedStore.getSnapshot()) return;
      if (!shouldAutoHideBar({ focusHeld: focusHeld.current, drawerOpen: openDrawers.current.size > 0 })) return;
      setHasCollapsed(true); setBarOpen(false);
    }, delay);
  }, [cancelHide]);
  const revealBar = useCallback(() => { cancelHide(); if (collapsedBefore.current) learn("expand"); setBarOpen(true); }, [cancelHide, learn]);
  /** The hover dwell timer: reveal only once it fires, and void it if the pointer leaves midway — this is the dividing line between "passing through to click a tab" and "wanting the action bar".
   *  Built in an effect and used only inside event handlers (the ref is never touched during render); revealBar uses stable callbacks and reads collapse history through a ref, so collapse and auth updates cannot cancel a pending dwell. */
  const dwell = useRef<Dwell | null>(null);
  useEffect(() => {
    const d = new Dwell(revealBar);
    dwell.current = d;
    return () => { d.cancel(); dwell.current = null; };
  }, [revealBar]);
  // Whenever the mode changes, any running dwell timer is voided — not only when this page flips the switch, but also
  // when another tab changes the preference (storage event). Otherwise a timer started under "auto" would still fire
  // and reveal after switching to "manual". Only dwell is cleared, not hideTimer: this effect also runs when hydration
  // swaps the default preference for the real one, and clearing hideTimer there would kill the intro-hold hide too.
  useEffect(() => { dwell.current?.cancel(); }, [barMode]);
  const switchBarMode = useCallback(() => {
    barModeStore.set(barMode === "auto" ? "manual" : "auto");
    // The switch was just clicked, so the bar has to stay put: clear any pending auto-hide (the dwell timer is voided by the effect above as the mode changes).
    cancelHide();
  }, [barMode, cancelHide]);
  const togglePinned = useCallback(() => {
    const next = !barPinned;
    barPinnedStore.set(next);
    if (next) revealBar();
  }, [barPinned, revealBar]);
  /** Explicit collapse (clicking the handle) — bypasses focusHeld, otherwise focus still sitting on the handle after the click would keep the bar open forever. */
  const collapseBar = useCallback(() => { cancelHide(); setBarOpen(false); }, [cancelHide]);

  const setDrawerOpen = useCallback((id: string, open: boolean) => {
    const drawers = openDrawers.current;
    const before = drawers.size;
    if (open) drawers.add(id); else drawers.delete(id);
    const effect = drawerHoldEffect(before, drawers.size);
    if (effect === "reveal") revealBar();
    else if (effect === "hide" && modeAutoHides(barMode) && !barPinned) scheduleHide();
  }, [revealBar, scheduleHide, barMode, barPinned]);
  const onDownloadOpen = useCallback((open: boolean) => setDrawerOpen("download", open), [setDrawerOpen]);
  const onHistoryOpen = useCallback((open: boolean) => setDrawerOpen("history", open), [setDrawerOpen]);
  const onSharingOpen = useCallback((open: boolean) => setDrawerOpen("sharing", open), [setDrawerOpen]);
  const onMenuOpen = useCallback((open: boolean) => setDrawerOpen("menu", open), [setDrawerOpen]);
  const onVersionsOpen = useCallback((open: boolean) => setDrawerOpen("versions", open), [setDrawerOpen]);

  // The intro hint runs once on mount. Toggling the pin later must not restart the timer: in manual
  // mode, unpinning means "stay where I left you", not "hide again in 2.6 seconds".
  useEffect(() => { if (!barPinnedStore.getSnapshot()) scheduleHide(INTRO_HOLD); return cancelHide; }, [scheduleHide, cancelHide]);


  // The action bar wraps (.controls folds onto a second row on narrow screens), so its height is not a constant; its
  // measured height drives two things at once: the bar sliding itself in, and the artifact being pushed down by
  // exactly that much (see --fs-bar-h in globals.css).
  // The variable is set on .fs-viewer rather than .fs-chrome: the stage and the bar are siblings, and CSS variables
  // only inherit downward, never sideways — set on the bar, the stage could not read it.
  // A top offset is used deliberately instead of transform: transform creates a containing block for position:fixed
  // descendants, so any full-screen overlay would be trapped inside the action bar's box. The drawers are now
  // portaled to body and no longer its descendants, but the constraint stays — the next overlay written directly
  // inside the bar should not trip over this again.
  useEffect(() => {
    const bar = barRef.current, viewer = viewerRef.current;
    if (!bar || !viewer) return;
    const sync = () => viewer.style.setProperty("--fs-bar-h", `${Math.round(bar.getBoundingClientRect().height)}px`);
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(bar);
    // ResizeObserver callbacks are tied to the rendering step and are not delivered while the page is hidden; a
    // resize listener is added as a fallback for the most common path (a width change), so the bar does not end up
    // half-collapsed on the frame right before returning to the foreground.
    window.addEventListener("resize", sync);
    return () => { ro.disconnect(); window.removeEventListener("resize", sync); };
  }, []);

  // Collapse the bar when the user clicks into the artifact. Focus moving into the iframe is the only "the user is
  // interacting with the artifact" signal the parent page can observe — pointer events never reach here. Switching
  // tabs also takes this path, and collapsing is equally harmless there.
  useEffect(() => {
    const onBlur = () => { if (!barPinned && document.activeElement === frameRef.current) collapseBar(); };
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, [collapseBar, barPinned]);

  function flash(msg: string) { setToast(msg); }

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (editing) titleInput.current?.select();
  }, [editing]);

  function openGate(action: GateAction) {
    setGate(action);
  }

  // Rename — inline title edit committed via PATCH /api/sites/<slug>.
  async function commitRename() {
    setEditing(false);
    const next = draft.trim();
    if (!next || next === title) { setDraft(title); return; }
    try {
      const res = await fetch(`/api/sites/${slug}`, {
        method: "PATCH",
        headers: { "content-type": "application/json", ...(editToken ? { "x-edit-token": editToken } : {}) },
        body: JSON.stringify({ title: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || t("Rename failed"));
      setTitle(data.title);
      setDraft(data.title);
      flash(t("Renamed"));
      router.refresh();
    } catch (e) {
      setDraft(title);
      flash(e instanceof Error ? e.message : t("Rename failed"));
    }
  }

  function openUpload() {
    if (!window.dispatchEvent(new Event("artifact:before-comment-scope-change", { cancelable: true }))) return;
    setUploadOpen(true);
  }

  // Save as new site — POST /fork then jump to the new independent site.
  async function fork() {
    if (forking) return;
    setForking(true);
    try {
      const res = await fetch(`/api/sites/${slug}/fork`, { method: "POST", headers:editToken ? {"x-edit-token":editToken} : {} });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || t("Save as new site failed"));
      // We own the fork: remember its fresh edit token so we can edit the new copy.
      if (data.editToken) rememberEditToken(data.slug, data.editToken);
      flash(t("Saved as a new site"));
      router.refresh();
      router.push(`/s/${data.slug}`);
    } catch (e) {
      flash(e instanceof Error ? e.message : t("Save as new site failed"));
      setForking(false);
    }
  }

  function onRolledBack() {
    setFrameKey((k) => k + 1); // reload the iframe to show the new current version
    window.dispatchEvent(new Event(OFFICIAL_CHANGED));
    flash(t("Rolled back · A new version was created"));
    router.refresh();
  }

  const portalHost = drawerHost(typeof document === "undefined" ? null : document);

  return (
    <div className="fs-viewer" ref={viewerRef} data-device={device} data-bar={barOpen ? "open" : "closed"} data-bar-mode={barMode}>
      {uploadOpen && <VersionUpload target={{ slug, title, kind, token: editToken, canOfficial: permissions.canManageSharing }} onClose={() => setUploadOpen(false)} onPublished={() => { window.dispatchEvent(new Event(ARTIFACT_REFRESH_EVENT)); }} />}
      <Coachmark name="expand" selector=".fs-handle" enabled={hasCollapsed && !barOpen && !uploadOpen} seconds={5} text={t("Click the arrow to expand the toolbar.")} />
      <div className="fs-stage-wrap">
        {props.takenDownReason != null && (
          <div className="fs-notice" role="status">
            <b>{t("Taken down by an administrator.")}</b>{" "}
            {props.takenDownReason ? t("Reason: {reason}.", { reason: props.takenDownReason }) : t("No reason was given.")}{" "}
            {t("Visitors see a removal notice. You can still open the site and save it as a new one; nothing here can be changed until it is restored.")}
          </div>
        )}
        {props.expiresAt != null && (
          <div className="fs-notice info" role="status">
            <b>{t("Published without an account.")}</b>{" "}
            {t("This site will be removed on {date}. Sign in from the browser that created it to keep it.", { date: formatDate(props.expiresAt, locale) })}{" "}
            {props.canSignIn && <a href={appPath(loginHref())}>{t("Sign in to keep it")}</a>}
          </div>
        )}
        {props.packageMode && <PackageNavigation key={`${viewedVersion}:${frameKey}`} directoryUrl={`/api/preview/${slug}/?v=${encodeURIComponent(viewedVersion)}`} versionId={viewedVersion}
          files={viewedVersion === props.versionId ? props.packageFiles : undefined}
          initialFile={viewedVersion === props.versionId ? props.initialPackageFile : undefined} frameRef={frameRef} syncLocation={viewedVersion === props.versionId} onLocation={setPackageFile} />}
        <div className="fs-stage">
          <SnapshotFrame
            key={`${props.versionId}:${frameKey}`}
            ref={frameRef}
            className="fs-frame"
            src={packagePreviewPath(`/api/preview/${slug}/?v=${encodeURIComponent(viewedVersion)}&r=${frameKey}`, viewedVersion === props.versionId ? props.initialPackageFile ?? null : null)}
            title={title}
            sandbox={props.packageMode ? "allow-forms allow-modals allow-scripts allow-popups" : "allow-forms allow-modals allow-scripts allow-popups allow-downloads"}
            allow="fullscreen"
          />
        </div>
      </div>

      <PreviewNavigation frameRef={frameRef} />
      <CommentWorkspace toolbarSlot={commentSlot} packagePaths={props.packageMode} onPreviewVersionChange={setCommentVersion} previewGeneration={frameKey} frameRef={frameRef} key={`${props.versionId}:main`} slug={slug} scope={{ siteId: props.siteId, versionId: props.versionId, entry: { kind: "main" } }} filePath={props.filePath} canDownload={canDownload} editToken={editToken} />

      {/* Top floating layer: when collapsed, only a thin hotzone + a persistent handle remain; when expanded, it is the full action bar as before. */}
      <div
        ref={chromeRef}
        className={`fs-chrome${barOpen ? " is-open" : ""}`}
        // Hover open/close only trusts a real mouse — the enter synthesized by a tap fights its own click, see isHoverPointer.
        // And it only reveals in "auto" mode, after the pointer has dwelled for HOVER_DWELL_MS: a cursor crossing the top
        // edge on its way to a browser tab triggers leave before the timer fires, the timer is voided, and the bar stays put
        // (see lib/bar-mode.ts).
        onPointerEnter={(e) => { if (hoverArmsReveal(barMode, isHoverPointer(e.pointerType))) dwell.current?.arm(); }}
        onPointerLeave={(e) => { dwell.current?.cancel(); if (!barPinned && leaveSchedulesHide(barMode, isHoverPointer(e.pointerType))) scheduleHide(); }}
      >
        {/* Devices without hover (touch screens) never get the hover reveal; tapping the hotzone/handle is their only toggle. */}
        <div className="fs-hotzone" aria-hidden="true" onClick={() => { if (barOpen) { setHasCollapsed(true); collapseBar(); } else { revealBar(); } }} />

        {/* The accessibility trade-off of the collapsed state: this header is opacity:0 + pointer-events:none
            when collapsed, but deliberately gets neither inert nor aria-hidden.
            · inert would disable the keyboard as well, and "Tab in and it auto-expands" is the only way keyboard
              users can enter this whole chrome (after going full-screen there is nothing else focusable on the
              page); adding it would lock keyboard users out.
            · aria-hidden over content that is still focusable is an ARIA violation in itself (focus would land in
              a subtree that "does not exist"), and it would make Back, Copy link and Edit — the only entry points
              — completely invisible to screen-reader users.
            So the collapsed state is treated as "visually collapsed, semantically still present", with two additions:
            the banner landmark gets a name, so screen-reader users browsing linearly know where they are; and
            onClickCapture expands the bar as well — assistive-technology activation goes through click on the
            element, bypassing pointer-events hit testing, so the action would take effect anyway; expanding just
            keeps the UI from being stuck in "the button is invisible but was already pressed". The real entry point
            for pointer-based assistive technology is the persistent .fs-handle, which carries
            aria-expanded/aria-controls and is on screen at all times. */}
        <header
          id="fs-bar"
          ref={barRef}
          className="app-header fs-bar"
          aria-label={t("Site action bar")}
          onClickCapture={revealBar}
          onFocusCapture={() => { focusHeld.current = true; revealBar(); }}
          onBlurCapture={(e) => {
            if (e.currentTarget.contains(e.relatedTarget)) return; // focus is just moving within the bar
            focusHeld.current = false;
            if (!barPinned && modeAutoHides(barMode)) scheduleHide();
          }}
        >
          {/* The frosted glass is its own layer: backdrop-filter also creates a containing block for position:fixed
              descendants; keeping it on this purely decorative layer keeps the ancestor chain of the drawers/login gate clean. */}
          <div className="fs-bar-glass" aria-hidden="true" />
          <ViewerBackLink label={t("Back to previous page")}><ViewerBrand /></ViewerBackLink>
          {props.collectionToken && <a className="collection-return" href={appPath(`/c/${props.collectionToken}`)}>{t("Back to collection")}</a>}
          <div className="header-mid">
            <div className="header-title-edit">
              {!permissions.canRename ? (
                <span className="header-title" title={title}>{title}</span>
              ) : editing ? (
                <input
                  ref={titleInput}
                  className="title-input"
                  value={draft}
                  maxLength={120}
                  aria-label={t("Site title")}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={commitRename}
                  onKeyDown={(e) => { if (e.key === "Enter") commitRename(); else if (e.key === "Escape") { setDraft(title); setEditing(false); } }}
                />
              ) : (
                <button type="button" className="header-title as-title" title={t("Click to rename")} onClick={() => { setDraft(title); setEditing(true); }}>
                  {title}<Pencil size={12} aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="viewer-meta">
              <span className="kind-chip">{kind === "single" ? t("Single file") : kind === "document" ? t("Document") : t("Folder")}</span>
              {props.mainAudience === "tenant" || props.mainAudience === "login" || props.mainAudience === "passcode" ? <span className="kind-chip">{t(AUDIENCE_LABELS[props.mainAudience])}</span> : <VisibilityChip visibility={props.visibility} />}
              <span className="dot" aria-hidden="true" />
            </div>
            <OfficialVersion slug={slug} versionId={viewedVersion} onStatus={officialStatus} onOpenChange={onVersionsOpen} />
          </div>
          <div className="controls">
            {/* Device preview stays on the bar: flipping widths while reading is a first-class act, not a setting. */}
            <div className="segmented device-switch" role="group" aria-label={t("Preview device")}>
              {DEVICES.map((d) => {
                const Icon = d.icon;
                return (
                  <button key={d.id} type="button" aria-pressed={device === d.id} aria-label={t(d.label)} title={t(d.label)}
                    onClick={() => setDevice(d.id)}
                    onKeyDown={event => {
                      const i = DEVICES.indexOf(d);
                      const n = DEVICES.length;
                      const next = event.key === "ArrowRight" ? (i + 1) % n
                        : event.key === "ArrowLeft" ? (i + n - 1) % n
                        : event.key === "Home" ? 0 : event.key === "End" ? n - 1 : null;
                      if (next === null || event.altKey || event.metaKey || event.ctrlKey) return;
                      event.preventDefault();
                      event.stopPropagation();
                      setDevice(DEVICES[next].id);
                      event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
                    }}>
                    <Icon size={16} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
            <ImmersivePreview slug={slug} versionId={viewedVersion} file={props.packageMode ? selectedPackageFile : undefined} />
            <button type="button" className="btn icon-only header-pin" aria-pressed={barPinned}
              aria-label={barPinned ? t("Unpin action bar") : t("Pin action bar")}
              aria-describedby={pinTip && barOpen ? pinTipId : undefined}
              onPointerEnter={(event) => { if (isHoverPointer(event.pointerType)) showPinTip(event.currentTarget); }}
              onPointerLeave={() => setPinTip(null)}
              onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) showPinTip(event.currentTarget); }}
              onBlur={() => setPinTip(null)}
              onClick={togglePinned}><Pin size={14} aria-hidden="true" /></button>
            {permissions.canManageSharing && <SharePanel key={slug} workTitle={title} slug={slug} visibility={props.visibility} onOpenChange={onSharingOpen} />}
            {!permissions.canManageSharing && permissions.needsLogin && (
              <LockedAction label={t("Sharing settings")} icon={<Share2 size={14} />} hint={t("Sign in required")} onOpen={() => openGate("share")} />
            )}
            {/* Secondary actions fold into one "···" menu so the bar keeps its width for the title: the device
                preview, the bare artifact, history, forking, the reveal-mode switch. */}
            <span className="viewer-comment-slot" ref={setCommentSlot} />
            <MoreMenu label={t("More")} iconOnly onOpenChange={onMenuOpen}>
            {mayEdit && <Link role="menuitem" className="menu-item" href={`/s/${slug}/edit${(commentVersion || props.pinnedVersionId) ? `?version=${encodeURIComponent(commentVersion || props.pinnedVersionId!)}` : ""}`}><Pencil size={14} aria-hidden="true" /> {t(officialVersion === viewedVersion ? "Create a new version" : "Edit")}</Link>}
            {!mayEdit && permissions.needsLogin && kind !== "document" && (
              <LockedAction variant="menu-item" label={t("Edit")} icon={<Pencil size={14} />} hint={t("Sign in required")} onOpen={() => openGate("edit")} />
            )}

              {permissions.canManageSharing && <SharePanel key={`views-${slug}`} slug={slug} visibility={props.visibility} entry="views" onOpenChange={onSharingOpen}/>}
              {permissions.canEditContent && <button role="menuitem" className="menu-item" onClick={openUpload}><FileUp size={14} /> {t("Upload new version")}</button>}
              {/* Named, not a bare external-link arrow: in almost every product that arrow reads as "share", and
                  on a private site the address it opens is exactly the one others cannot use. */}
              <a
                role="menuitem"
                className="menu-item"
                href={appPath(props.packageMode ? withPackageFile(presentationUrl, selectedPackageFile) : presentationUrl)}
                target="_blank"
                rel="noreferrer"
                title={t("Open presentation mode. Access stays unchanged.")}
              >
                <ExternalLink size={14} aria-hidden="true" /> {t("Open in new window")}
              </a>
              {canDownload && <SiteDownload label={props.packageMode ? t("Download package") : undefined} slug={slug} versionId={commentVersion || props.pinnedVersionId || props.versionId} editToken={editToken} onOpenChange={onDownloadOpen} />}
              {/* Reading history needs no identity — the versions API is open, and only rollback is gated. */}
              <VersionHistory initialPermissions={permissions} onUpload={permissions.canEditContent ? openUpload : undefined} variant="menu-item" canDownload={canDownload} slug={slug} editToken={editToken} onBeforeRollback={() => window.dispatchEvent(new Event("artifact:before-comment-scope-change", { cancelable: true }))} onRolledBack={onRolledBack} onOpenChange={onHistoryOpen} />
              <button type="button" role="menuitem" className="menu-item" onClick={fork} disabled={forking || !permissions.canReadSource} title={t("Copy into a separate new site")}>
                {forking ? <Loader2 size={14} className="spin" /> : <Copy size={14} aria-hidden="true" />} {t(commentVersion && commentVersion !== latestVersion ? "Save latest version as new site" : "Save as new site")}
              </button>
              <span className="menu-sep" role="separator" />
              {/* Reveal-mode switch. Each state writes "what it is now, what clicking will change it to" into its title:
                  the "mouse + click" icon = manual (opens only when the handle is clicked), the "mouse" icon = automatic
                  (opens when the mouse rests on the top edge). */}
              <button
                type="button"
                role="menuitem"
                className="menu-item fs-mode"
                data-bar-mode={barMode}
                onClick={switchBarMode}
                aria-label={barMode === "auto" ? t("Action bar: opens automatically. Click to switch to manual") : t("Action bar: opens manually. Click to switch to automatic")}
                title={barMode === "auto"
                  ? t("Action bar: automatic. Rest the mouse on the top edge for 0.2 s to open it; it hides again when the mouse leaves. Click to switch to manual (opens/closes only when you click the handle).")
                  : t("Action bar: manual. Opens/closes only when you click the handle above; moving the mouse across the top edge does nothing. Click to switch to automatic (opens after the mouse rests on the top edge for 0.2 s).")}
              >
                {barMode === "auto" ? <MousePointer2 size={14} aria-hidden="true" /> : <MousePointerClick size={14} aria-hidden="true" />}
                {barMode === "auto" ? t("Action bar: automatic") : t("Action bar: manual")}
              </button>
            </MoreMenu>
            {/* Identity is always pinned to the far right, separated from the site actions by a divider: it belongs to
                "who you are", not to "what this site can do". */}
            <span className="controls-sep" aria-hidden="true" />
            <AuthButton variant="avatar" />
          </div>
        </header>

      </div>

        {/* Persistent handle: touch screens have no hover, and keyboard/mouse users also need a visible "there is
            something here". It hangs off the bottom edge of the action bar, which puts it right at the top of the
            screen when collapsed. */}
        <button
          type="button"
          className="fs-handle"
          data-open={barOpen}
          onFocus={() => { focusHeld.current = true; cancelHide(); }}
          onBlur={(event) => {
            if (barRef.current?.contains(event.relatedTarget)) return;
            focusHeld.current = false;
            if (!barPinned && modeAutoHides(barMode)) scheduleHide();
          }}
          onPointerEnter={(e) => { cancelHide(); if (hoverArmsReveal(barMode, isHoverPointer(e.pointerType))) dwell.current?.arm(); }}
          onPointerLeave={(e) => { dwell.current?.cancel(); if (!barPinned && leaveSchedulesHide(barMode, isHoverPointer(e.pointerType))) scheduleHide(); }}
          aria-expanded={barOpen}
          aria-controls="fs-bar"
          aria-label={barOpen ? t("Hide action bar") : t("Show action bar")}
          title={barOpen ? t("Hide action bar") : t("Show action bar")}
          onClick={() => { if (barOpen) { setHasCollapsed(true); collapseBar(); } else { revealBar(); } }}
        >
          {barOpen ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
        </button>

      {pinTip && barOpen && portalHost && createPortal(
        <div id={pinTipId} role="tooltip" className="header-pin-tooltip" style={pinTip}>
          {barPinned ? t("Allows the action bar to hide automatically") : t("Keeps the action bar visible")}
        </div>,
        portalHost,
      )}

      {/* The login gate is portaled to body as well: the CSS says it (z-index 80) sits above the drawers (70), but
          `.fs-viewer` is position:fixed and therefore a stacking context of its own — an 80 left inside it cannot
          beat a 70 already mounted on body, and that ordering would be meaningless. */}
      {gate && portalHost && createPortal(
        <LoginGate
          action={gate}
          returnTo={gate === "edit" ? `/s/${slug}/edit` : `/s/${slug}`}
          onClose={() => setGate(null)}
        />,
        portalHost,
      )}

      <div className={`toast${toast ? " show" : ""}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}
