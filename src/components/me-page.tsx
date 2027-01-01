"use client";

import "./library-layout.css";
import PackageJobs, { PackageTaskBadge } from "@/components/package-jobs";
import { usePackageJobs } from "@/components/use-package-jobs";

import { appPath } from "@/lib/app-path";
// /me — the person's own sites: title and the upload action, two scopes (created by me / I can
// edit), the folder rail and list, and the low-frequency account tools (publish tokens, the
// applications connected through OAuth) behind one menu instead of more tabs.
//
// Signed out — an anonymous creator, or every visitor on a deployment with no identity provider —
// the page still lists the sites THIS BROWSER created: the owner tokens in local storage, matched
// against the server's list (which the server page resolved for this viewer, so the browser's own
// unlisted and private sites are in it). That list is the only index an anonymous creator has, and
// the product looked exactly like this before identity existed; identity only adds to it.
import { useRouter, useSearchParams } from "next/navigation";
import type { DirectoryPage } from "@/lib/directory-query";
import { adminFetch } from "@/components/admin/format";
import DirectoryLoading from "@/components/directory-loading";
import AppShell from "@/components/app-shell";
import Link from "next/link";
import { useCallback, useMemo, useEffect, useState, type KeyboardEvent } from "react";
import { ArrowUp, History, ListChecks, Loader2, Settings2, UserRound, ChevronDown } from "lucide-react";
import PublishTokensCard from "@/components/publish-tokens";
import ConnectedAppsCard from "@/components/connected-apps";
import MySites from "@/components/my-sites";
import RecentList from "@/components/recent-list";
import { useRecentShelf } from "@/components/recent-sites";
import MoreMenu from "@/components/more-menu";
import { useT } from "@/components/locale-provider";
import { loginHref, useAuth } from "@/lib/use-auth";
import { refreshAuth } from "@/lib/auth-store";
import type { SiteSummary } from "@/lib/types";
import { NO_SLUGS, mergeMySites, useOwnerSlugs } from "@/lib/my-sites";

type TabId = "owned" | "collab" | "recent" | "uploads" | "tokens" | "connections";

type AccountLookup<T> = { userId: string; status: "loading" | "error" | "success"; value?: T };

// Each lookup owns its retry and result. A failed request must not erase another
// lookup's successful result, or expose data from a previously signed-in account.
function useAccountLookup<T>(userId: string | undefined, fetchValue: () => Promise<T>) {
  const [result, setResult] = useState<AccountLookup<T> | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    fetchValue().then(value => {
      if (alive) setResult({ userId, status: "success", value });
    }, () => {
      if (alive) setResult(previous => ({ userId, status: "error", value: previous?.userId === userId ? previous.value : undefined }));
    });
    return () => { alive = false; };
  }, [userId, attempt, fetchValue]);
  const current = result?.userId === userId ? result : null;
  const retry = () => {
    if (!userId) return;
    setResult({ userId, status: "loading", value: current?.value });
    setAttempt(value => value + 1);
  };
  return { status: current?.status ?? "loading", value: current?.value, retry };
}

async function loadTenantManager() {
  const { tenants } = await adminFetch<{ tenants: { id: string; role: string; disabledAt: number | null }[] }>("/api/tenants");
  return tenants.some(x => x.id !== "anonymous" && !x.disabledAt && x.role === "admin");
}
async function loadUnclaimedCount() {
  return (await adminFetch<{ sites: unknown[] }>("/api/me/adopt")).sites.length;
}

type MePageProps = { allSites: SiteSummary[]; directory?: DirectoryPage; userId?: string };

function navigateTabs(event: KeyboardEvent<HTMLDivElement>) {
  if (event.metaKey || event.altKey || event.ctrlKey) return;
  const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button[role="tab"]'));
  const index = tabs.findIndex(tab => tab === event.target);
  if (index < 0) return;
  const next = event.key === "ArrowLeft" ? (index + tabs.length - 1) % tabs.length
    : event.key === "ArrowRight" ? (index + 1) % tabs.length
    : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : -1;
  if (next < 0) return;
  event.preventDefault();
  tabs[next].focus();
  tabs[next].click();
}

export default function MePage(props: MePageProps) {
  const auth = useAuth();
  const router = useRouter();
  const t = useT();
  const currentId = auth.user?.id;
  const stale = !auth.loading && currentId !== props.userId;
  useEffect(() => {
    // A failed lookup is not a confirmed account change. Refreshing the server payload
    // cannot repair the client check and may repeatedly discard the rendered directory.
    if (stale && !auth.error) router.refresh();
  }, [stale, auth.error, currentId, props.userId, router]);

  // A storage/focus update changes the client identity, not the server payload. Hide
  // every account-scoped child until the payload belongs to the confirmed identity.
  if (stale && auth.error) return <AppShell><p className="page-note" role="alert">{t("Could not verify your account. Please try again.")}</p><button className="btn" onClick={() => void refreshAuth()}>{t("Retry account check")}</button></AppShell>;
  if (stale) return <AppShell><p className="page-note" role="status"><Loader2 size={14} className="spin" /> {t("Loading…")}</p><button className="btn" onClick={() => router.refresh()}>{t("Try again")}</button></AppShell>;
  return <MePageContent key={props.userId ?? "guest"} {...props} />;
}

function MePageContent({ allSites, directory, userId }: MePageProps) {
  const t = useT();
  const auth = useAuth();
  const user = auth.loading && userId ? {id:userId} : auth.user;
  const {oidcEnabled} = auth;
  const tenantAccess = useAccountLookup(user?.id, loadTenantManager);
  const unclaimed = useAccountLookup(user?.id, loadUnclaimedCount);
  const loading = auth.loading && !userId;
  const router = useRouter();
  const params = useSearchParams();
  const packageJobs = usePackageJobs();
  const tab = (params.get("tab") ?? "owned") as TabId;
  const setPicked = (tab: TabId) => router.push(`/me?tab=${tab}`, {scroll:false});
  const browserSlugs = useOwnerSlugs();
  const mine = useMemo(() => mergeMySites(allSites, browserSlugs, NO_SLUGS), [allSites, browserSlugs]);
  const load = useCallback(() => router.refresh(), [router]);
  // Every browser has a view history, signed in or not — the third tab is the same for both.
  const shelf = useRecentShelf(allSites);
  const clearHistory = () => { if (window.confirm(t("Clear your view history? The sites themselves are not affected."))) shelf.clear(); };


  return (
    <AppShell>
      {loading && <DirectoryLoading />}

      {!loading && !user && (
        <>
          <div className="library-bar">
            <h1 className="sr-only">{t("My sites")}</h1>
            <div className="work-tabs" role="tablist" onKeyDown={navigateTabs} aria-label={t("Account views")}>
              <button type="button" role="tab" id="me-tab-browser" aria-controls="me-panel" aria-selected={tab === "owned"} tabIndex={tab === "owned" ? 0 : -1} onClick={() => setPicked("owned")}>
                {t("Created in this browser")} · {mine.length}
              </button>
              <button type="button" role="tab" id="me-tab-recent" aria-controls="me-panel" aria-selected={tab === "recent"} tabIndex={tab === "recent" ? 0 : -1} onClick={() => setPicked("recent")}>
                <History className="library-history-icon" size={17} aria-hidden="true" />
                <span className="library-history-label">{t("Recently viewed")}</span><span className="library-tab-count"> · {shelf.items.length}</span>
              </button>
              <button type="button" role="tab" id="me-tab-uploads" aria-controls="me-panel" aria-selected={tab === "uploads"} tabIndex={tab === "uploads" ? 0 : -1} onClick={() => setPicked("uploads")}>
                <ListChecks className="library-tasks-icon" size={18} aria-hidden="true" />
                <span className="library-tasks-label">{t("Upload tasks")}</span> <PackageTaskBadge model={packageJobs} />
              </button>
            </div>
            <div className="work-tabs-tools">
              {tab === "recent"
                ? shelf.items.length > 0 && <button type="button" className="quiet" onClick={clearHistory}>{t("Clear history")}</button>
                /* Identity is an addition, never a wall: the sign-in offer sits beside the list, and only where an IdP exists. */
                : oidcEnabled && <a className="quiet" href={appPath(loginHref(typeof window === "undefined" ? "/me" : `/me${window.location.search}`))}>{t("Sign in to see your sites on every device")}</a>}
              <Link className="library-upload" href="/"><ArrowUp size={18} aria-hidden="true" /> <span>{t("Upload")}</span></Link>
            </div>
          </div>
          <div role="tabpanel" id="me-panel" aria-labelledby={tab === "uploads" ? "me-tab-uploads" : tab === "recent" ? "me-tab-recent" : "me-tab-browser"}>
            {/* No onMutated: the list is the server page's prop, and useSiteActions already calls router.refresh() after a delete or rename. */}
            {tab === "uploads" ? <PackageJobs model={packageJobs} /> : tab === "recent" ? <RecentList shelf={shelf} /> : <MySites sites={mine} />}
          </div>
        </>
      )}

      {user && (
        <>
          <div className="library-bar">
            <h1 className="sr-only">{t("My sites")}</h1>
            <div className="work-tabs" role="tablist" onKeyDown={navigateTabs} aria-label={t("Account views")}>
              <button type="button" role="tab" id="me-tab-owned" aria-controls="me-panel" aria-selected={tab === "owned"} tabIndex={tab === "owned" ? 0 : -1} onClick={() => setPicked("owned")}>
                {t("Library")}<span className="library-tab-count">{directory?.query.scope === "owned" ? ` · ${directory.ownedTotal ?? directory.counts.all}` : ""}</span>
              </button>
              <button type="button" role="tab" id="me-tab-collab" aria-controls="me-panel" aria-selected={tab === "collab"} tabIndex={tab === "collab" ? 0 : -1} onClick={() => setPicked("collab")}>
                {t("I can edit")}<span className="library-tab-count">{directory?.query.scope === "collab" ? ` · ${directory.ownedTotal ?? directory.counts.all}` : ""}</span>
              </button>
              <button type="button" role="tab" id="me-tab-recent" aria-controls="me-panel" aria-selected={tab === "recent"} tabIndex={tab === "recent" ? 0 : -1} onClick={() => setPicked("recent")}>
                <History className="library-history-icon" size={17} aria-hidden="true" />
                <span className="library-history-label">{t("Recently viewed")}</span><span className="library-tab-count"> · {shelf.items.length}</span>
              </button>
              <button type="button" role="tab" id="me-tab-uploads" aria-controls="me-panel" aria-selected={tab === "uploads"} tabIndex={tab === "uploads" ? 0 : -1} onClick={() => setPicked("uploads")}>
                <ListChecks className="library-tasks-icon" size={18} aria-hidden="true" />
                <span className="library-tasks-label">{t("Upload tasks")}</span> <PackageTaskBadge model={packageJobs} />
              </button>
            </div>
            <div className="work-tabs-tools">
              {tab === "recent" && shelf.items.length > 0 && <button type="button" className="quiet" onClick={clearHistory}>{t("Clear history")}</button>}
              {/* Publish tokens are kept in the account tools menu. */}
              <Link aria-label={t("Sharing preferences")} href="/me/sharing" className="quiet account-tool-button"><Settings2 size={15} aria-hidden="true" /><span>{t("Sharing preferences")}</span></Link>
              <MoreMenu iconOnly label={t("Account tools")} buttonClassName="quiet account-tool-button" buttonContent={<><UserRound size={15} aria-hidden="true" /><span>{t("Account tools")}</span><ChevronDown size={13} aria-hidden="true" /></>}>
                {auth.isAdmin ? <Link role="menuitem" className="menu-item" href="/admin/tenants">{t("Tenant management")}</Link> : tenantAccess.value && <Link role="menuitem" className="menu-item" href="/tenants">{t("Tenant settings")}</Link>}
                <button type="button" role="menuitem" className="menu-item" data-active={tab === "tokens"} onClick={() => setPicked("tokens")}>{t("Publish tokens")}</button>
                <button type="button" role="menuitem" className="menu-item" data-active={tab === "connections"} onClick={() => setPicked("connections")}>{t("Connected applications")}</button>
              </MoreMenu>
              <Link className="library-upload" href="/"><ArrowUp size={18} aria-hidden="true" /> <span>{t("Upload")}</span></Link>
            </div>
          </div>

          {([
            { key: "tenants", lookup: tenantAccess, message: t("Could not load tenant settings access."), retryLabel: t("Retry tenant settings access"), visible: !auth.isAdmin },
            { key: "claims", lookup: unclaimed, message: t("Could not check for unclaimed artifacts."), retryLabel: t("Retry checking unclaimed artifacts"), visible: true },
          ]).map(({ key, lookup, message, retryLabel, visible }) => visible && lookup.status !== "success" && (
            <p key={key} className="account-lookup-notice" data-account-lookup={key} role={lookup.status === "error" ? "alert" : "status"}>
              <span>{lookup.status === "error" ? message : key === "tenants" ? t("Checking tenant settings access…") : t("Checking for unclaimed artifacts…")}</span>
              {lookup.status === "error" && <button type="button" className="btn sm" aria-label={retryLabel} onClick={lookup.retry}>{t("Try again")}</button>}
            </p>
          ))}
          {Boolean(unclaimed.value) && <p className="account-claim-notice"><Link href="/me/claim">{t("Add browser-created artifacts to my account")}</Link><span>{t("{n} artifacts available", { n: unclaimed.value! })}</span></p>}
          <div role="tabpanel" id="me-panel" aria-labelledby={tab === "owned" || tab === "collab" || tab === "recent" || tab === "uploads" ? `me-tab-${tab}` : undefined} aria-label={tab === "tokens" ? t("Publish tokens") : tab === "connections" ? t("Connected applications") : undefined}>
            {(tab === "owned" || tab === "collab") && directory && <MySites key={directory.query.scope} sites={directory.sites} directory={directory} userId={userId} onMutated={load} manage={tab === "owned"} />}
            {tab === "recent" && <RecentList shelf={shelf} />}
            {tab === "uploads" && <PackageJobs model={packageJobs} />}
            {tab === "tokens" && <div className="account-tool"><PublishTokensCard /></div>}
            {tab === "connections" && <div className="account-tool"><ConnectedAppsCard /></div>}
          </div>
        </>
      )}
    </AppShell>
  );
}
