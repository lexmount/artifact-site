"use client";

import { appPath } from "@/lib/app-path";
// The application shell: one horizontal header — wordmark, primary navigation, then the quiet
// language control, the source on GitHub and the account — and the page. Black on near-white, one hairline under the header, nothing else. The
// viewer (/s, /v) keeps its own full-screen chrome because there the artifact is the page.
import Link from "next/link";
import { BookOpen, Compass, Folder, House, Shield, type LucideIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import NavigationStatus from "@/components/navigation-status";
import NotificationBell from "@/components/notifications/notification-center";
import AuthButton from "@/components/auth-button";
import GithubMark from "@/components/github-mark";
import { setLocaleCookie, useLocale, useT } from "@/components/locale-provider";
import { LOCALES } from "@/lib/i18n";
import { useAuth } from "@/lib/use-auth";

/** Where the source lives: the one outbound link in the header, so a constant rather than a setting. */
const InsideShell = createContext(false);

const REPO_URL = "https://github.com/lexmount/artifact-site";

/** EN | 中文 as one capsule: the current language is highlighted, the other is one click away. */
function LanguageMenu() {
  const t = useT();
  const locale = useLocale();
  return (
    <div className="lang-switch" role="group" aria-label={t("Choose a language")}>
      {LOCALES.map((l) => (
        <button key={l} type="button" aria-pressed={locale === l} onClick={() => { if (l !== locale) setLocaleCookie(l); }} lang={l === "zh-CN" ? "zh-CN" : "en"}>
          {l === "zh-CN" ? "中文" : "EN"}
        </button>
      ))}
    </div>
  );
}

export default function AppShell(props: { children: ReactNode; section?: "admin" }) {
  const inside = useContext(InsideShell);
  return inside ? props.children : <InsideShell.Provider value={true}><ShellContent {...props}/></InsideShell.Provider>;
}
function ShellContent({ children, section }: { children: ReactNode; section?: "admin" }) {
  const t = useT();
  const path = usePathname();
  const [expanded, setExpanded] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  // One cached fetch per page load, shared with the account button below.
  const { isAdmin, user, oidcEnabled } = useAuth();

  const nav: { href: string; label: string; icon: LucideIcon; active: boolean }[] = [
    { href: "/", icon: House, label: t("Home"), active: path === "/" },
    { href: "/explore", icon: Compass, label: t("Explore"), active: path.startsWith("/explore") },
    { href: "/me", icon: Folder, label: t("My artifacts"), active: path.startsWith("/me") },
    { href: "/for-agents", icon: BookOpen, label: t("Agent guide"), active: path.startsWith("/for-agents") },
  ];
  if (isAdmin && section !== "admin") nav.push({ href: "/admin", icon: Shield, label: t("Admin"), active: false });

  return (
    <>
      <header className="site-header">
        <Link className="brand" href="/" aria-label={t("artifact-site home")}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a static wordmark, served as is */}
          <img src={appPath("/brand/logo.png")} alt="artifact-site" width={205} height={68} />
        </Link>
        {section === "admin" ? (
          <>
            <span className="header-section">{t("Administration")}</span>
            <nav aria-label={t("Navigation")}>
              <Link href="/">{t("Back to sites")}</Link>
            </nav>
          </>
        ) : (
          <>
            <button type="button" className="nav-toggle" ref={toggle} aria-expanded={expanded}
              aria-controls="primary-navigation" aria-label={t("Navigation")} onClick={() => setExpanded(!expanded)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d={expanded ? "M5 5l14 14M5 19L19 5" : "M2 8h20M2 16h20"} />
              </svg>
            </button>
            <nav id="primary-navigation" aria-label={t("Navigation")} onKeyDown={event => {
              if (event.key === "Escape" && expanded) {
                setExpanded(false);
                toggle.current?.focus();
              }
            }}>
              {nav.map(({ href, label, active, icon: Icon }) => (
                <Link key={href} onClick={() => setExpanded(false)} href={href} className={[active && "active", href === "/admin" && user && oidcEnabled && "nav-admin-desktop"].filter(Boolean).join(" ") || undefined} aria-current={active ? "page" : undefined}>
                  <Icon className="nav-icon" size={20} aria-hidden="true" />
                  {label}<NavigationStatus />
                </Link>
              ))}
            </nav>
          </>
        )}
        <div className="header-actions">
          <LanguageMenu />
          {/* Source, notifications and identity form one compact utility group. */}
          <a className="github-link" href={appPath(REPO_URL)} target="_blank" rel="noopener noreferrer" aria-label={t("Source code on GitHub")} title={t("Source code on GitHub")}>
            <GithubMark />
          </a>
          <NotificationBell />
          <AuthButton variant="avatar" />
        </div>
      </header>
      <main className={`page-main${section === "admin" ? " page-admin" : ""}`}>{children}</main>
      <footer className="page-footer">
        <span>artifact-site</span>
        {/* The in-product guide: file limits, the full publishing spec, the machine-readable version. */}
        <Link href="/for-agents">{t("Help & docs")}</Link>
      </footer>
    </>
  );
}
