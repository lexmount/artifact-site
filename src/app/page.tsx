// Home introduces agent publishing and collaboration, then shows the viewer's recent work.
//
// `listSites()` is every site this VIEWER may see listed, not "mine" — the browser derives
// "recently viewed" FROM this list. Why the viewer is resolved here at all: the list hides
// unlisted sites, and handing down the bare public directory would hide your own unlisted site
// from your own recent shelf. So the query gets the viewer, and the exception stays server-side.
import StudioGallery, { studioStyle } from "@/components/studio-gallery";
import { headers } from "next/headers";
import type { Metadata } from "next";
import AppShell from "@/components/app-shell";
import HomePublishActions from "@/components/home-publish-actions";
import HomeExample from "@/components/home-example";
import "@/components/home-landing.css";
import HomeRecent from "@/components/home-recent";
import { listSites, listViewerFromRequest } from "@/lib/sites";
import { resolvePublicBase } from "@/lib/publish-skill";
import { forwardedProto } from "@/lib/http";
import { getLocale, getT } from "@/lib/i18n-server";
import { marketingMetadata } from "@/lib/marketing-metadata";
import { platformCopy } from "@/lib/platform-copy";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [h, locale, t] = await Promise.all([headers(), getLocale(), getT()]);
  return marketingMetadata({
    base: resolvePublicBase(h),
    path: "/",
    locale,
    title: t(platformCopy.title),
    description: t(platformCopy.description),
  });
}

export default async function Home() {
  const t = await getT();
  // A server component has headers, not a Request, and both cookie readers key off the scheme
  // (`__Host-` on https, the bare name on plain-http dev). Next fills in x-forwarded-proto, so the
  // synthesized URL carries the real scheme instead of guessing one and missing the cookie.
  const h = await headers();
  const proto = forwardedProto(h) === "https" ? "https" : "http";
  const viewer = await listViewerFromRequest(
    new Request(`${proto}://x/`, { headers: { cookie: h.get("cookie") ?? "" } }),
  );
  const [sites, ownedSites] = await Promise.all([listSites(viewer), listSites(viewer, { ownedOnly: true, limit: 6 })]);
  // The AI entry hands out THIS deployment's own address, same resolution as /for-agents(.md).
  const base = resolvePublicBase(h);

  return (
    <AppShell>
      <section className="hero landing" style={studioStyle}>
        <StudioGallery />
        <div className="hero-copy">
          <h1>
            <span className="studio-subject">
              <span>{t("You")}</span>{" "}
              <span><span className="studio-spark" aria-hidden="true">
                <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.5">
                  {Array.from({ length: 8 }, (_, i) => <path key={i} d="M20 3Q14 12 20 20T20 37" transform={`rotate(${i * 22.5} 20 20)`} />)}
                </svg>
              </span>{t("Agents")}</span>{" "}
              <span>{t("Friends")}<span className="studio-face" aria-hidden="true" /></span>
            </span>{" "}
            <span className="studio-verb">{t("create together")}</span>
          </h1>
          <p className="deck">{t("Publish pages, reports and documents.")}{" "}<br />{t("Get feedback and refine them with your agent.")}</p>
          <HomePublishActions base={base} />
        </div>
      </section>
      <HomeExample />

      <HomeRecent allSites={sites} ownedSites={ownedSites} />
      <section className="home-faq">
        <h2>{t("Common questions")}</h2>
        <div>
          <details>
            <summary>{t("How do I publish a website?")}</summary>
            <p>{t("Build your site locally, then upload the output folder or archive. Put index.html at its root to open the homepage first.")}</p>
          </details>
          <details>
            <summary>{t("Who can read my work?")}</summary>
            <p>{t("Check sharing settings before sending the link. A private work needs an explicit grant. Reading a work does not grant editing access.")}</p>
          </details>
          <details>
            <summary>{t("Can I keep a review on one version?")}</summary>
            <p>{t("Create a fixed version link for that review. Its discussion stays separate when you update the main link.")}</p>
          </details>
        </div>
      </section>
    </AppShell>
  );
}
