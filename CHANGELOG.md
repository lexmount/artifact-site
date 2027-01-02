# Changelog

All notable changes are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/);
versions follow semver. Tagging `vX.Y.Z` publishes `ghcr.io/lexmount/artifact-site:X.Y.Z`.

## Unreleased

- Center the navigation, add a compact phone menu and use neutral selection
  colours and clearer keyboard focus across the app.

- Resume comment positioning when a background tab becomes visible, even if
  the preview was suspended while the page loaded.

- Publish from a redesigned home page with a local, interactive review example,
  keyboard-friendly paste controls and a guide to sharing and fixed versions.
  The opening illustration adapts to phones and supports reduced motion.

- Support AWS identities instead of stored secrets. `ARTIFACT_S3_ACCESS_KEY_ID` and
  `ARTIFACT_S3_SECRET_ACCESS_KEY` are now optional: leave both empty and the S3 client uses the AWS
  default credential chain, so EKS Pod Identity, IRSA, ECS task roles and instance profiles work. A
  half-set pair is refused, and `ARTIFACT_S3_ENDPOINT` may be empty for AWS S3 when
  `ARTIFACT_S3_REGION` is set. Setting `ARTIFACT_DATABASE_AUTH=rds-iam` signs an Amazon RDS IAM
  authentication token for every new Postgres connection, so the URL carries no password; the
  region comes from the RDS host name or `AWS_REGION`. See [Run on AWS with IAM
  identities](SELFHOST.md#run-on-aws-with-iam-identities).
- Start comments beside the preview and reply from a discussion card. The
  original quote, sharing context and draft stay with the conversation.
- Organize the library around folders, search and a collapsible filter bar.
  Select a page of results together and browse public work in a wider grid.
- Add optional [MCP Apps previews](docs/MCP.md#inline-previews) for HTML sites, file
  directories, PDF and converted Word and PowerPoint documents. Set `ARTIFACT_MCP_APPS=on`
  and configure `ARTIFACT_PUBLIC_URL` to enable them for compatible remote clients.
- Fix PDF previews in embedded browsers missing newer JavaScript built-ins.
  Existing document URLs continue to use the same viewer and worker paths.
- Open a folder or archive's root `index.html` automatically, including existing uploads,
  shared links and presentation mode. Recognize `index.htm` and case variants; keep a
  persistent “View files” escape and preserve the selected file or directory through
  refresh, history and passcode entry. A single enclosing folder is also recognized;
  packages with multiple roots or deeper sites still open their directory.
- Show the current access policy first in the sharing dialog. Open comments
  from the reading toolbar or start one directly from the preview.
- Switch preview sizes with the keyboard, find a revision by number and
  check the main link's current audience next to the copy action.
- Regenerate package directory pages from the version manifest using the current site title
  and viewer language, including old uploads. The stored platform directory HTML is no
  longer displayed; uploaded files and their original downloads remain unchanged.
- Keep the focused file or folder visible when the directory preview shrinks.

- Prepare CLI 0.6.2 against the public server API: remove unsupported data, record-collection
  and offline-snapshot commands and publication flags; reject ignored download-file and
  rollback-lock options before sending requests. Restore ZIP export and fixed-version shares.
- Rebuild the bundled skill from the open-source runtime and API contract, removing unsupported
  data persistence and comment inheritance instructions. Clean compiled output before packaging
  so removed commands cannot survive in the npm distribution.

- Switch between cards and rows in Explore, navigate library tabs with the keyboard,
  and return to all notifications from an empty unread list.
- Wrap long file picker labels so the version upload dialog fits narrow screens.

- Stop a lost idle Postgres connection from crashing the server. When Postgres ended an idle
  connection (a failover, a restart or an idle timeout), the connection pool's unhandled `error`
  event ended the process. It is now logged as `[db] lost an idle Postgres connection` and the pool
  opens a new connection for the next query.

## 0.6.1 — 2026-11-24

- Remove the global site browser and its navigation from Administration. The System action-log viewer supports exact target IDs, requires and audits a reason for reading a known site's records, and refreshes the unfiltered log after maintenance without replaying prior site reads. Existing user-ID and known system-target filters need no management reason; unresolved targets and sites without a valid reason share a 404 response to prevent existence probing. Overview statistics remain available; site events in global audit views are limited to the signed-in administrator’s own actions.
- Retire `GET /api/admin/sites` with HTTP 410 for all credentials. Limit authorization site choices to owned sites and site-administrator grants assigned directly to the user, without group, platform or tenant administrator discovery overrides. Remove the file list from tenant-detail responses. Add an audited exact-address/ID lookup and Site actions form for assignment, take-down, deletion and recovery without an operator token. Authorization management supports the same exact lookup with a reason. Tenant audit collections expose only workspace governance events. Exact authorization lookup returns the same unavailable response for unknown, deleted, disabled-workspace or unauthorized sites. Deep site paths, app-relative paths under a mount prefix, and version-share URLs are accepted. Revoked and expired share links remain historical identifiers under independent management authorization; share access remains denied. Exact lookups distinguish elevated management/operator access from ordinary access in the audit trail; editing the lookup form preserves an independently selected authorization resource. Console mutations use stable site-ID routes while the legacy slug routes remain available.

- Default internal admin-log reads to the visible scope; complete site history requires an explicit scope after authorization. Keep user-level sharing-default changes in workspace audit history. Normalize and validate every site-mutation reason before changing state, including rejecting NUL; optional restoration reasons remain optional. Preserve readable errors for required administrative reasons. Bound mutation bodies to 4096 bytes and keep assignment reasons, including recipient attribution, on one line within 500 characters. Remove the unused administrative download component mode.

- **Incompatible API change:** `POST /api/admin/sites/<slug>/owner` now requires a non-empty assignment reason. Existing scripts sending only `{"email":"recipient@example.com"}` receive HTTP 400; send `{"email":"recipient@example.com","reason":"Verified recovery request"}` instead. The same requirement applies to the new `/api/admin/sites/by-id/<site-id>/owner` route.

- **Incompatible API change:** Missing sites on legacy slug PATCH/DELETE routes now return HTTP 404 with `Site not found`, replacing HTTP 400 with `No such site` (take-down/delete) or `The site is not deleted` (undelete). Existing-site state errors remain HTTP 400. Exact audit filters now reject unresolved IDs and slugs with HTTP 404 instead of silently returning empty/partial results.

## CLI and skills 0.6.0 — 2026-11-24

- Ship a complete layered agent skill, npm and shell installation, safe update checks and
  checksummed deployment references. Preserve local edits and existing account credentials.
- Add CLI data and record commands, safe streamed downloads and publication recovery needed
  by the current references. Keep the public release's dependency updates and MCP safety hints.
- Add a manual Release workflow for publishing the CLI and skill assets independently of
  the server image. The CLI release tag is immutable; interrupted uploads remain drafts.

## 0.5.0 — 2026-11-23

- Preserve trailing slashes in OIDC issuer identifiers so Authentik sign-in and back-channel logout work, while retaining exact discovery and token issuer validation. Configure the issuer exactly as advertised by the provider.

- Upgrade Next.js to 16.4.6 and sharp to 0.35.5, and disable the unused image optimizer while continuing to serve images directly.

- Update the server and CLI to MCP SDK 1.32.2 and Zod 4.6.7, and refresh affected runtime dependencies including proxy-addr. Production dependency audits report no known advisories at release preparation.

- Simplify sharing controls, protect main links with passcodes, and share directly from My sites.
- Apply sharing changes atomically to selected sites, with explicit public-access and Discover-listing confirmation.
- Keep sharing menu actions active when touch input moves focus before the click, including Safari, while preserving keyboard navigation and outside dismissal.
- Drag sites into folders and preview permission changes; keep content timestamps and ordering unchanged when sharing changes.
- Put agent publishing guidance first on the homepage and align navigation and directory action icons.
- Add anonymous `/AGENTS.md` and `/llms.txt` discovery documents, and preserve canonical subpaths in agent documentation links and standalone images.

- Browse uploaded folders and ZIP/RAR/7z/TAR packages as file directories, with sandboxed previews and authorized original downloads.
- Process packages in recoverable background jobs; resume archive chunks across browser, CLI and MCP uploads and inspect progress in Upload tasks.
- Trace upload timings and support authorized S3 downloads with consistent range handling.
- Add `make upgradecn` for upgrades using the USTC Debian package mirror.

- Browse shared collections by folder, with permission-filtered counts, search and links that preserve the selected folder through sign-in.
- Add automatic OIDC sign-in and explicit account switching. Respect local sign-out, preserve return destinations, and protect the selected account from delayed login responses.
- Support opt-in OAuth identity claims through UserInfo, preserve them during artifact-scope consent, and declare explicit MCP tool safety hints.
- Distinguish access denial, missing sites and missing versions, with sign-in, retry and account-switch actions that preserve the original URL.
- Filter My works by sharing status and show public author names in Recently viewed. Existing login identifiers are never backfilled as author names.
- Recover stalled or failed browser account checks through a same-tab retry without repeatedly refreshing My sites.

- Serve static card thumbnails without scripts, event handlers, or embedded pages to avoid sandbox script errors in the browser console; preserve PDF filename posters and escaped noscript text, and retain existing iframe permissions and preview CSP.

- Show recoverable account-page errors when tenant access or browser-artifact checks fail, with independent retries that preserve other available account actions.

- Show collection sharing beside the All sites heading with a shared-state icon badge. Replace the account Workspaces entry with role-appropriate tenant settings, and separate explicit browser-artifact claiming into a default-tenant confirmation page.

- Preserve folder icons with a shared-link badge, expose folder actions beside the heading, and confirm renames in a cancellable dialog. Clarify folder-sharing visibility effects in English and Simplified Chinese.

- Keep personal-site rows stable while sharing summaries load, use compact access labels, and omit default-source notices in the list.


- Keep scope-sharing confirmation buttons separate from scrolling permission previews. Simplify default document sharing, show personal preferences only for the default publishing tenant, group tenant defaults under Settings, open tenant details from list rows, and align sharing icons. Updated English and Simplified Chinese UI.

- Keep copies of revoked-scope documents private, including when sharing changes during the copy.


- Keep revoked scope access closed when legacy comment settings or ownership changes create a manual override. Allow tenant and signed-in readers to load sandboxed preview resources while enforcing live permission revocation and version restrictions.

- Preserve fork privacy under sharing defaults and scope rules, and retain requested official designation. Stopping a scope invalidates unavailable followers without changing their document settings; restored documents stay closed until an authorized manager resumes following. Block link copying while custom sharing edits are unsaved or saving, and allow retrying settings-load failures.

- Add tenant and per-tenant personal sharing defaults for new documents, with folder and all-owned-sites sharing, permission previews, manual overrides, current-default restoration, and access-filtered collection links. Independent links and direct grants remain separate; explicit document stop-all revokes them. The new controls support English and Simplified Chinese.

- Return refreshed tenant member lists to the first page so removing the last member on a page does not hide remaining members.

- Allow administrators to change disabled accounts' publishing defaults without restoring access, and to re-enable a legacy disabled `init` tenant.

- Add tenant administration with generated internal IDs, unique English identifiers, member roles, and default publishing tenant changes that preserve existing memberships and artifacts.

- Centralize publication transactions and reader projections behind a deployment integration boundary; default publishing and access behavior remain unchanged.

- Declare the mounted favicon in the initial document head so browsers do not request a root-level icon during streamed navigation.

- Keep comment URL changes synchronized with the router while preserving viewer return paths, including after sharing updates refresh the page.

- Open approved platform links from sandboxed previews through host confirmation, preserving browser sign-in and safe new-tab behavior in normal, shared and presentation viewers.

- Fix failed sign-outs silently reloading, stale browser account state, and sign-in celebrations without a confirmed session; preserve subpath deployment URLs and invalidate account caches across tabs.

### Added

- A fixed `/artifact-site` Dockerfile for platforms that cannot pass build arguments;
  the standard Dockerfile continues to default to a root deployment.

- Configurable build-time URL paths for single-address deployments, including browser APIs,
  previews, share links, login, CLI and MCP OAuth. Existing root deployments keep their defaults.
  Document gateway redirects and discovery rewrites for moving to a new canonical address;
  users changing addresses sign in and authorize clients again. Reserved application prefixes
  are rejected before deployment; publish recovery links use the current component's mount.

### Changed

- Expire automatic artifact update notices across refreshes, allow outside-click and Escape dismissal, and avoid repeating dismissed versions.

- Preserve viewer return chains through copied artifacts, browser Back/Forward and language changes without relying on Referer headers.

- Save main-link visibility immediately, with pending-copy protection and failure rollback. Clarify visibility labels and icons with touch-accessible explanations. Return from a viewer to its entry page across version changes and reloads, falling back to Home for direct links.

- Allow retrying failed sharing settings while the comments request is still pending; ignore replaced responses.

- Adapt mobile sharing to a compact bottom sheet with inline member actions and a single-row copy footer.

- Group sharing into collaborators, link access and a persistent copy footer. Prefetch basic settings, reuse session-scoped data across openings, and refresh permissions without collapsing the panel. Keep advanced data on demand and clear cached settings on account changes.

- Tighten the sharing popover, restore expandable advanced-sharing drawers, move visit history to More, and edit member grants inline with searchable member choices.

- Make new artifacts private by default and stop automatic CLI/MCP share creation. Add main-link visibility tools and commands, with independent sharing kept as an advanced action.
- Simplify sharing into one main link, explicit access changes, comment settings and members. Keep new independent-link creation above the advanced list. Presentation tabs retain the host viewer and sandbox.
- New artifacts allow authorized readers to read comments before signing in; posting requires sign-in. Pausing new discussions retains read access. Existing comment visibility and independent discussions remain unchanged.

- Cloud-version links in the README and all translations now point to the current hosted address.

- Advanced share-link creation stays collapsed at the top until New share link is opened.
  Access settings load before actions become available, and failed reads offer retry.
  Main-link access and copy feedback replace the former private-site education bubbles.
- A toolbar immersive-preview action opens the viewed version in a new tab without platform
  controls, retaining the preview's access checks and sandbox CSP. At widths up to 480px,
  toolbar metadata and actions use two rows to keep version and action controls reachable.

## 0.4.0 — 2026-09-24

A local MCP server: `npx @artifact-site/cli mcp` starts a stdio relay to your deployment's `/mcp`,
so clients and directories that only launch local commands can publish, search, read and update
artifacts too; the MCP Registry now lists the npm package next to the hosted endpoint. Campaign
tags survive analytics redaction, and operators can claim their MCP connector on Glama.

**Upgrading.** A drop-in upgrade: no database migrations and no required configuration changes.
`ARTIFACT_GLAMA_CLAIM` is a new optional setting.

### Added

- `artifact-site mcp` (CLI): a local stdio relay to the deployment's `/mcp`, for clients and
  directories that only start local commands. It uses `ARTIFACT_SITE_URL`/`ARTIFACT_SITE_TOKEN` or
  the saved login; signed out, it still lists the tools from a bundled copy (generated from the
  server, checked in CI). The MCP Registry listing now carries the npm package next to the remote
  endpoint.
- `ARTIFACT_GLAMA_CLAIM` serves Glama's HTTP ownership challenge at `/.well-known/glama.json`, so an
  operator can claim their deployment's MCP connector listing on glama.ai. Unset, nothing is served.
- GA4 keeps **campaign attribution**: the landing page view carries `utm_source`, `utm_medium` and
  `utm_campaign` when each is lowercase `[a-z0-9._-]` of at most 40 characters, so links shared in
  chat apps or email no longer count as direct traffic. Later events and every other query
  parameter stay redacted.

### Fixed

- Fix the viewer pin icon shrinking and add localized mouse-hover/keyboard-focus help without sticky tooltips after touch taps.
- Align work-list sorting beside search and keep Explore counts right-aligned, with a stacked mobile layout.

## 0.3.0 — 2026-09-24

Comments become a working review loop: comment on a selection, reply with images and mentions,
search discussions, and record which version addressed the feedback — with a personal inbox that
tells you when someone replies. Authorization moves onto database role bindings, the browser can
upload a new version of an existing artifact, and list and preview loading gets substantially
faster.

**Upgrading.** Stop every instance sharing the database, then deploy this release; 0.2.0 binaries
cannot run against the cleaned authorization schema, and old and new authorization writers must not
run together. See [RBAC](docs/RBAC.md) for the deployment and backup requirements. Migrations run at
startup. No configuration changes are required; two new optional settings are listed below.

### Added

- **Comment on a selection.** Select text in an HTML artifact or a selectable PDF and comment on it,
  with verified citations and file/page labels. Managers composing from the main artifact can choose
  a live, version-compatible share discussion; each destination keeps its own draft, and share
  management links directly to the independent discussion.
- **Rich comments.** Lightweight links and inline code with a safe preview, plus pasted or uploaded
  image attachments on comments and replies. Image drafts survive reloads, uploads can be retried or
  cancelled individually and show progress, oversized rasters are re-encoded proportionally, and
  image reads are protected by the discussion's own permissions. Abandoned drafts expire after seven
  days and removed attachments are cleaned up.
- **Mentions.** Permission-checked @mentions in comments, replies and edits, with a
  keyboard-accessible searchable picker, an extensible candidate policy, and mention identities that
  survive drafts and text edits.
- **Discussion search and version results.** Search comment text and replies within your authorized
  discussions, filter discussions you took part in, and record the version that addressed a
  discussion without moving or auto-resolving the original feedback. Result associations keep
  actor/time audit records and hide inaccessible target versions.
- **Notification inbox.** Follow discussions — authors and first-time repliers follow automatically,
  explicit unfollows persist — and get a personal in-app inbox for replies and mentions, with
  permission-checked deep links and revocable version-scoped share receipts. Retention is
  configurable (`ARTIFACT_NOTIFICATION_RETENTION_DAYS`, console-overridable).
- **Comments for agents.** Read-only comment listing, discussion and context tools in MCP and CLI,
  historical source reads and exports, and an Agent feedback-to-update workflow that revises a site
  in place while preserving its address.
- **Authorization on database role bindings.** Role catalogs and grants move to `permissions`,
  `roles`, `role_permissions` and `role_bindings`. Existing tenant administrators and site roles
  migrate at startup. Administration → Authorization and scoped grant editors in Sharing and
  Workspaces offer viewer/commenter/editor/admin roles for named members, own-workspace members and
  global everyone. Disabled accounts are revocable, administrative authorization reads are audited,
  and share-link scope, CLI/MCP identity and immediate revocation are unchanged.
- **New version from the browser.** One upload panel in the library, the viewer's More menu and
  version history replaces an existing site's contents — HTML, folder/ZIP or document — with
  conflict acknowledgement, and localized quota guidance for new sites and new versions.
- **Public page metadata.** Open Graph and Twitter cards for the home, Explore and agent-guide
  pages, crawler rules and a marketing-only sitemap. Artifact pages keep their policy-aware share
  cards and stay out of search results.
- **CLI and MCP.** Personal-folder listing and moves, explicit public-catalog lookup, operator
  identity reporting, and search ownership labelled independently.
- Slow-read diagnostics can be enabled per deployment (`ARTIFACT_PERF_LOG_MS`); no SQL or
  credentials are logged.

### Changed

- **Faster lists and previews.** Navigation loading states stream in a persistent shell and recent
  routes are reused for 30 seconds; personal lists are paginated with permissions and folder data in
  one response, and the public directory paginates and searches in SQL. Live list thumbnails are
  replaced by metadata covers, with sandboxed previews loading progressively once visible cards stay
  on screen. Permission lookups are deduplicated and abandoned requests are cancelled. The agent
  reference loads on demand with cached rendering. Bundled-proxy response buffering is disabled.
- **Sharing settings.** New share-link creation sits at the top of both the drawer and the expanded
  view, the editor opens by default, external visit data moves to its own tab beside share links and
  people, and the external-traffic counting rule is explained in an accessible tooltip. Share URLs
  render as single-line truncated links with a separate copy button. Quick audience links, mobile
  quick sharing as a bottom sheet, and account-and-site-scoped private-site guidance replace the
  persistent private-link warning.
- **Viewer and header.** A compact viewer header around logo, title and version; adaptive collapsed
  controls that blend with the artifact background; header pinning that survives storage failures;
  unified product branding across readers, owners, editors and notification viewers.
- **Account menu.** Language selection becomes a compact checked submenu, notification-center and
  language entries are added, and the signed-in identity animates into place instead of flashing a
  login entry.
- **Comment polling** drops from 10 seconds to at most 30, suspends background timers and coalesces
  foreground refreshes.
- **CLI JSON compatibility.** `whoami.tokenStatus` now reports `unidentified` rather than `rejected`
  for credentials without an identified account, and gains an operator field.
- Site deletion replaces the browser prompt with an accessible confirmation and retryable errors.
- The READMEs present the hosted service as the cloud version hosted by Lexmount alongside
  self-hosting, in all six languages, keeping the anonymous upload and expiry details.
- Retired authorization tables, columns, the old collaborators API and edit-policy controls are
  removed; grant management is `/api/authorization/*`. Visibility, share links, ownership and
  anonymous management are unchanged.

### Fixed

- Parallel uploads and re-uploads preserve file metadata and SHA-256 receipts, keeping entry-page
  detection stable; aggregate limits are enforced against the merged state and retryable contention
  is reported as `upload_conflict`.
- Pure `#fragment` links inside hosted artifacts stay same-document: native anchor activation is
  preserved, including event cancellation, stopped propagation, repeated named anchors, keyboard
  focus, nested SVG links and image-map areas. Authored `href` values are restored before preview
  history handlers run so table-of-contents highlighting still matches.
- Accounts, sites and permissions survive an OIDC subject change for the same verified email
  address; historical duplicates resolve to the earliest account, with migration logging.
- Site action menus stay inside the viewport — flipping above the trigger when needed, scrolling on
  short screens, respecting mobile zoom and the soft keyboard, and restoring keyboard focus on
  dismissal — so bottom-row actions including Delete remain reachable.
- Comment previews, posting and image uploads work on LAN HTTP origins where `crypto.randomUUID` is
  unavailable.
- Comment result associations made with personal API tokens are attributed to agents, matching OAuth
  attribution and audit records.
- Bundled PDF links open in the sandboxed PDF.js reader while raw downloads and range reads keep
  working.
- Search drafts and view selections survive delayed navigation; directories refresh after publishing
  or copying; pagination keeps working alongside search.
- Keyboard focus returns correctly when closing account menus and leaving discussions; closed visit
  explanations are hidden from assistive technology; aborted view-history and stale identity
  responses are ignored.

## 0.2.0 — 2026-09-17

Comments and reactions on artifacts, recoverable publishing for large trees, OAuth for MCP
clients, tenant-scoped RBAC, official versions and the multilingual README. Upgrading applies
database migrations automatically; no configuration changes are required.

### Added

- **Comments.** Version- and share-isolated comment threads with replies, author editing,
  moderation, resolution, main-link policy settings and audited access. Comments can be anchored
  to a selection in HTML, image and PDF artifacts (Office documents fall back to whole-file
  comments), reviewed against the exact version they were written on, and bundled as authorized
  context for agents. Anonymous visitors can read but not write.
- **Comment sidebar.** All review happens in the artifact's right sidebar: owner share feedback,
  version/source/author/status filters, original-version previews, inline replies, resolve/undo,
  an overlapping-marker chooser, a mobile sheet and per-tab draft recovery that survives
  sign-in and refreshes. Old review bookmarks redirect to the sidebar.
- **Reactions and read progress.** Account-scoped emoji reactions on comments and replies with a
  searchable Unicode picker (categories, recent, skin tones), unread discussion indicators and
  private cross-device read progress (local for anonymous readers). Migration
  `0006-comment-engagement`. Signed anonymous artifact likes.
- **Recoverable publishing.** Authenticated CLI publishing safely extracts ZIPs, preflights HTML
  entries, uploads large trees file by file, persists credential-free progress and recovers lost
  commit responses. Publication results are idempotent for seven days with owner-scoped HTTP/MCP
  status queries, atomic result/version commits and fencing against superseded attempts; staged
  uploads are kept for six hours. File-transfer rate limits are separate from publication limits.
- **OAuth for MCP clients.** ChatGPT, Claude and any client that implements MCP authorization
  can connect to `/mcp` by signing in instead of pasting a token: this server is now its own
  OAuth 2.1 authorization server — authorization code with PKCE (S256), refresh tokens with
  rotation, RFC 9728 / RFC 8414 discovery, Client ID Metadata Documents and dynamic client
  registration — with a consent page at `/oauth/authorize`, the scopes `artifacts:read` and
  `artifacts:write`, and **Connected applications** in My sites to disconnect. Personal and
  operator tokens work unchanged. New settings, also editable from the console:
  `ARTIFACT_OAUTH_CLIENT_HOSTS`, `ARTIFACT_OAUTH_DCR`, `ARTIFACT_OAUTH_APP_SCHEMES`. The agent
  guide's MCP tab offers both ways in.
- **Tenant-scoped RBAC** with `init` and `anonymous` system tenants, tenant/site administrators,
  permanent editor memberships, independent view/comment/edit share modes and fixed-version links.
  Workspaces provides member management and explicit anonymous-artifact claiming. Legacy
  collaborators now have editing rights only; signing in alone no longer grants editing or
  automatically claims anonymous sites. See [RBAC](docs/RBAC.md).
- Encrypted, version-scoped preview credentials that recheck share revocation and tenant access.
  A shared database key is generated automatically; platform administrators can rotate it from
  Settings without a restart. `PREVIEW_SIGNING_SECRET` is an optional first-start seed.
- **Official versions.** Designate one current or historical version as official from the
  viewer, upload confirmation, My sites, CLI or MCP. Latest links keep following updates; fixed
  shares and immutable snapshots stay unchanged.
- **Share link management.** Sharing settings open in a large window; newly created links can be
  retrieved and copied after reopening; link settings and guest-list changes require an explicit
  save with an audience-impact confirmation. Links carry names, creation sources and version
  summaries, drafts are protected, historical links are grouped, and site visibility changes are
  confirmed. Historical hash-only links remain valid but cannot be recovered.
- Version-aware ZIP downloads in the viewer, My sites, editor, version history and platform site
  administration. Administrative downloads require a reason and record an export audit. Owners and
  editors can export saved content after a takedown; deleted sites remain unavailable. ZIPs include
  all saved files (including document originals), not editor drafts.
- Home-page **Recently viewed / Recently updated** tabs (updates show only owned sites, newest
  first). Browser history now covers unlisted sites and shared/pinned entrances, forgets sites
  that turned out inaccessible, and stays local to the browser (up to 50 sites).
- View counts: My sites lists total recorded views; new opens across direct/share entrances are
  collapsed per reader and site for 30 minutes, preview crawlers are filtered consistently,
  lifetime opens are distinguished from seven-day external visits, and optional view-detail
  retention drains in time-budgeted batches while preserving cumulative counts.
- Platform-admin **audit retention** setting (0–3650 days, default 0 = forever) for site, admin
  and RBAC logs, with time-budgeted maintenance cleanup and a manual System action. Console
  settings override `ARTIFACT_AUDIT_RETENTION_DAYS`; expired deletions are permanent.
- Opt-in **GA4 browser analytics** with runtime configuration, public-URL hostname defaults,
  redacted page context and explicit account/publishing/sharing events. Configuration errors
  never break pages; failure telemetry is limited to write-request failures.
- An installable **agent skill** (`npx skills add lexmount/artifact-site`) and a streamlined README
  in all six languages with a hosted-product comparison and clearer CLI/MCP entry points. README
  in 简体中文, 日本語, Deutsch, Français and Español under `docs/`.
- CLI: `artifact-site --version` (and `-v`) prints the installed package's version.
- The header links to the project's GitHub repository on every page that shares the header.

### Changed

- Viewer version status, snapshot navigation and official designation are consolidated into a
  compact toolbar menu; side actions dock to the edge behind a slim, initially collapsed handle.
- RBAC is enforced consistently across browser, API, CLI and MCP: title editing for account
  owners/admins, anonymous management token validation, retired owned-site tokens, disabled disown,
  explicit RBAC actions for report APIs and one version-range rule for previews and comments.
  Credentials and roles are rechecked during upload staging and final publication; share edits are
  merged under the authorization transaction and revision-aware clients reject stale settings.
  Read-only OAuth sessions no longer advertise writes.
- MCP/personal-token authentication is preserved; clients gain tenant/share context and share
  mode/version controls. `email` remains a compatible alias of the `people` share policy.
- The CLI only falls back after confirmed pre-publication 413 errors and no longer automatically
  retries unsafe writes on server errors.

### Fixed

- Artifact resource queries are kept separate from preview controls so CSS, scripts, images,
  fonts and data with `?v=` cache tags load correctly.
- Public and unlisted artifact viewers now need editor-or-higher source-export permission to fork
  (Save a copy), download original files or export ZIPs. Rendered content remains readable.
- Concurrent RBAC operations no longer exhaust the PostgreSQL connection pool while waiting for
  the administration lock; version access checks are free of duplicate read audits.
- Follow-share preview keys are rechecked after publication; official-version subresources are
  served; inaccessible latest-version IDs are omitted from agent comment context.
- Tenant and same-report version constraints are added without rewriting historical ownership or
  visibility; retired edit-policy values no longer affect sharing responses.
- Home tab headings use the original section-heading typography; comment quotations are limited to
  30 characters, whole-file comments are labelled, and reaction tooltips no longer clip. Comment
  refresh sits with the header actions, the rail marker toggle stays while the panel is open, and
  expanded filters sit above the read tabs.

## 0.1.0 — 2026-09-14

The first public release.

### Added

- Administrators can assign unowned sites to an existing verified account from the console,
  including email administrators on deployments without PUBLISH_API_TOKEN.
- Remote MCP at `/mcp` with authenticated Streamable HTTP, full artifact operations, bounded
  binary upload/download chunks, and independent CLI/MCP onboarding. Personal tokens can be
  created in the browser and revoked in My sites.
- An explicit Home link in the main navigation, highlighted on the home page.
  Narrow headers keep account controls together and navigation on a scrollable second row;
  administrators can use the account menu instead of a duplicate navigation entry.
- Agent guide with prompt, CLI and MCP tabs, deployment-aware authentication instructions,
  copyable commands and Cursor configuration, complete tool reference and troubleshooting.
  Home and README entries link directly to the connection guide. Installation uses npm's global
  prefix; token input supports Bash and zsh. Authentication guidance distinguishes public reads,
  the default anonymous setup, and operator-token verification.
- **Search and read for agents.** `GET /api/search?q=` finds sites by what they say (every word
  must occur; title matches first; Chinese works without any database extension) among the sites
  the caller may list, and `GET /api/sites/:slug/text` returns a site's current version as plain
  text — HTML stripped, pdf/docx/pptx text extracted — or one file of it. CLI `search` / `read`,
  MCP `artifact_site_find` / `artifact_site_read`, and a section in the agent guide. Text is
  extracted right after each publish (never in the request path) into a new `site_texts` table.
  Existing sites are indexed by the maintenance tick (now driven by searches as well as
  publishes, 20 seconds per hour) — search is partial until that catches up; the console's
  System page has an "Index search text of existing sites" button to do it now. Reading is
  never partial: an un-indexed site is extracted on the spot. Memory is bounded before anything
  is read — text files are read as a 2 MB prefix, documents over 40 MB are indexed by title only,
  office archives inflate only their text parts (16 MB each, 32 MB total), and at most two
  extractions run at once per process.
- **Console settings.** The "who may do what" policy — who can create, what anonymous creators
  may do, default visibility, anonymous-site expiry and the four quota caps — is editable at
  `/admin/settings` without a rebuild (console > environment > default; "Use environment" hands
  control back; every save is logged). Stored in a new `settings` table keyed by scope, the seat
  reserved for tenants.
- **Anonymous creators can be kept to reading** (`ARTIFACT_ANONYMOUS_SITES=read-only`, or the
  console): the creating browser can open its site; editing, sharing, renaming and deleting ask for
  a sign-in, after which the site belongs to that account.
- **Agent guide version.** `/for-agents.md` carries `skill_version` in its frontmatter and every
  API response the header `X-Artifact-Site-Skill-Version` (a hash of the guide's text, so it changes
  with every edit and needs no bumping). The guide tells agents to refetch it when the two differ,
  so an installed copy cannot silently go stale after an upgrade.
- **"My sites" has a folder rail and a search box.** Folders sit in a left column with their
  counts (All / Unfiled / each folder), the grid filters by title or address, and narrow screens
  fall back to the chip row. Folders themselves are unchanged.
- **Quotas and anonymous-site expiry.** `ARTIFACT_QUOTA_SITES_PER_USER` / `_BYTES_PER_USER` cap an
  account's live sites and stored bytes (every version counts), `_PER_ANON` the same for an
  anonymous browser; a write over a cap answers `403 quota_exceeded` with the numbers. Everything
  is unlimited by default. `ARTIFACT_ANON_SITE_TTL_DAYS` removes sites published without an
  account that many days after their last change unless adopted by an account — a normal delete, restorable by
  an administrator within the retention window; the creator sees the date on the site and the
  create response carries `expiresAt`. The users view shows usage against the caps.
- **Administration console** at `/admin` (Overview, Users, Sites, System; an entry in the account
  menu for administrators, 404 for everyone else) and its API. `ARTIFACT_ADMIN_EMAILS` names
  administrators by sign-in e-mail; `PUBLISH_API_TOKEN` as a Bearer keeps working for scripts.
  `/api/admin/*` lists users (site count, stored bytes) and sites (owner, size, state), disables accounts
  (sign-in refused, sessions and publish tokens revoked), takes sites down (served to the owner
  only; visitors get a removal notice and 410 from the API), deletes and restores sites, and runs
  maintenance. Owners see a banner with the reason on a taken-down site and a chip in "My sites".
  Every act is written to a new `admin_log` table, including an administrator opening a private
  or taken-down site (`site.view`) — administrators can read any site the console lists, but
  cannot write to it. Owners see their site's slice of that log under "Administrator activity"
  in the site's More menu (`GET /api/sites/:slug/admin-activity`): dates, actions and reasons,
  never the administrator's identity. `/api/auth/me` reports `isAdmin`.
- **Deleted sites can be restored.** Deleting a site no longer removes its files at once: they are
  kept for `ARTIFACT_DELETED_RETENTION_DAYS` (default 30) and purged afterwards, automatically
  about once an hour on a replica that sees traffic, or from the administration API.
- **Account-level folders** (#35): "My sites" folders are stored on the account once signed in and follow the user across devices (`/api/me/folders`); the browser-local shelf is imported once after sign-in (folders matched by name, sites filed where the account had no opinion yet) and then retired. Signed-out browsers and deployments without an IdP keep the local behaviour unchanged.
- `ARCHITECTURE.md`, `CODE_OF_CONDUCT.md`, issue and pull-request templates, README screenshots,
  and `scripts/export-public.sh` (produces the public-repository tree without internal docs).
- `@artifact-site/cli` (`cli/`): a command-line client (`publish`, `update`, `export`, `share`, `list`, `rollback`, …) with the same artifact operations available through remote MCP, with device sign-in, chunked upload for large trees and PDFs, and `expected_version` locking.
- Apache-2.0 license, `SECURITY.md` (threat model and disclosure process), `CONTRIBUTING.md`.
- GitHub Actions CI (typecheck, lint, unit tests, Postgres integration tests, Docker build) and a
  tag-triggered release workflow that publishes a multi-arch image to GHCR.
- Single-host deployment kit: `make up` with a bundled Postgres 18, optional Gotenberg and Caddy,
  pre-flight `make doctor`, `make backup` / `make restore`, image packaging for offline hosts.
- Startup self-check that prints the effective backends and refuses configurations that could
  not work (missing database URL, incomplete S3 settings, `login` policy without an IdP).
- English as the source language for UI copy, with Simplified Chinese as a selectable locale
  (cookie `ah_locale`, else `Accept-Language`).

### Changed

- **The interface follows the design team's system.** Black on near-white with one light-green
  accent, the system sans font, and a horizontal header (Home · Explore · My sites · Agent guide,
  EN | 中文, a prominent Sign in). The home page leads with the drop zone and the one line to hand
  an agent; My sites has a folder rail, list and grid views, and tabs for created / editable /
  recently viewed (the full history, with remove and clear); the viewer bar carries device
  preview, Edit and Sharing with the rest behind "···"; the editor is one bar with Edit / Preview
  and Save new version; the console, activation and sign-in pages use the same tokens. Signed out,
  My sites still lists the sites this browser created. `globals.css` was consolidated — dead rules,
  stacked overrides and six reduced-motion blocks folded — and two hygiene tests keep it that way
  (every styled class is used, every zh-CN key is referenced). (#105)

- Make MCP upload errors actionable, reuse owner/session resolution per chunk, and count project files independently of transfer chunks. Keep final byte counts consistent; clarify discarded Office/ZIP drafts, verify UI tool labels against discovery, and improve CLI search-limit and share-inspection handling.

- The MCP connection page displays the access token as editable plaintext and provides a separate
  copy-token button, with success/failure feedback and disabled copying when empty.

- Remote MCP now exposes 15 task-oriented tools instead of 24, with usage examples, parameter
  guidance and server instructions. List/search, identity/limits, details/history/shares and
  export/download are consolidated; uploads use start/write/cancel and commit via publish/update.
  Refresh client tool discovery after upgrading; see docs/MCP.md for migration. Staged publish
  now follows inline publish's public-share default; pass `share: false` to keep it unshared.
- CLI recommends `find` for listing/search and `update --title` for renaming. Old commands remain
  compatible but are hidden from top-level help. Add `edit`, `fork` and `info --shares` to expose
  the existing client capabilities; remove obsolete local MCP setup instructions.

- Removed open claiming by URL; the old claim API returns 410. Use personal-token publication,
  original-browser sign-in, or Administration → Sites → Assign owner for unowned sites.
- Removed the local `artifact-site mcp` stdio command. Configure a remote URL and Bearer token
  instead; the standalone CLI retains its artifact operations.
- **`ARTIFACT_CLOUDDESK_URL` is now `ARTIFACT_ASSISTANT_URL`.** The optional embedded assistant lost its
  product name in code, docs and the environment; the old variable is still read, so nothing breaks
  on upgrade. Weekly Dependabot updates (npm, CLI, actions, Docker) are enabled.
- **Viewer action bar.** The brand ("Sites") is visually separated from the site title, and the
  title keeps its width on narrow windows instead of running under the controls. Edit, upload a new
  version, version history, save as new site, share editable link and the reveal-mode switch are
  folded into a "More" menu; device preview, sharing and "open in new window" stay on the bar.
- **Postgres is the only metadata store.** SQLite remains for the test suite and is refused at
  runtime. Deployments that relied on the SQLite default must provide `ARTIFACT_DATABASE_URL`;
  existing SQLite data is not migrated.
- **Default visibility no longer depends on the hostname.** `ARTIFACT_DEFAULT_VISIBILITY`
  decides; unset it is `public` only when `ARTIFACT_PUBLIC_URL` is empty (local development) and
  `private` otherwise. Intranet deployments that want open links set `public` explicitly.
- File storage is inferred from `ARTIFACT_S3_BUCKET` when `ARTIFACT_STORAGE_DRIVER` is unset.
- Default upload ceiling raised to 300 MB per version (streamed upload path); `.env.example`
  suggests 100 MB for internet-facing hosts.
- Package renamed to `artifact-site`; company-specific deployment documentation removed from the public tree.
- Dependencies: Next.js 16.3.4 (pulls in sharp 0.35 / libvips fixes), postcss 8.5.28 override,
  transitive updates — `npm audit` reports no known vulnerabilities.
- API error mapping: an unexpected server-side failure now answers `500 {"error":"internal error"}`
  (logged server-side) instead of echoing the exception message with status 400. Validation
  errors (bad upload, path, title, edit shape, malformed JSON) keep their 400 and message.

### Fixed

- Preserve staged uploads after version conflicts, so an explicitly approved retry can reuse bytes.
  MCP dispatch skips only duplicate caller limits, retaining independent secret-scoped limits.
- Operator uploads no longer turn derived credentials into anonymous ownership cookies, quotas
  or expiry. Upload creation rejects callers denied by the create policy before storing files.
- Office-document updates enforce atomic expected-version checks; chunked conflicts return the
  same structured recovery details as inline updates. MCP counts each operation once and gives
  file chunks a separate transfer budget. Unexpected storage errors are logged server-side.
- CLI uploads retain the server-issued upload identity across requests, fixing chunked uploads
  with an operator token. Invalid MCP credentials are rate limited before database lookup.
- Chunked updates recheck permissions and enforce optional expected-version conflicts, shared
  by CLI and MCP. Upload chunk metadata uses compare-and-set to reject concurrent overwrites.
- Inline JSON and multipart uploads enforce the byte limit while reading the body, even without
  Content-Length or with an understated value; new sites, version uploads and source edits share
  the guard. Oversized streams are cancelled before parsing.
- Server-side PDF text extraction keeps PDF.js and its worker together in the runtime image.
  Existing text indexes for all sites (including HTML and folders) are refreshed once, lazily on reads or through the bounded maintenance backfill
  using an additive extractor-version column, repairing previously empty PDF text and search results.
- The container includes the project's Apache/MIT license texts and NOTICE. CI boots the final
  image with disposable Postgres and runs browser and PDF read/search acceptance checks.
- Browser tests use current thumbnail/search controls and an explicit English locale. The CLI
  documents and declares Node 24+ to match its dependencies, with a packed-install check in CI.
- **Publish tokens are stored per server** (`~/.config/artifact-site/tokens/<host>`), by the CLI
  and by the agent guide alike; the legacy single `token` file is adopted on first use. Two
  deployments no longer overwrite each other's token — the cause of "sign in again every session".
  The guide now checks `ARTIFACT_SITE_TOKEN` first (sandboxes with a fresh HOME), verifies the token
  with `GET /api/auth/me` before uploading, and a refused token answers `401` with a reason:
  `token_unknown` (issued by another deployment — authorise here, keep the other) or
  `token_revoked`. `artifact-site whoami` says the same in words.
- The chunked upload path (`/api/uploads`, per-file `PUT`, commit) now applies the same CSRF rule
  as `POST …/versions` when it targets an existing site: cookie-authenticated requests must carry
  a matching `Origin`; edit tokens, publish tokens and the admin bearer are exempt. Sessions for a
  new site follow the deployment create policy, checked before upload and again at commit.
- `SECURITY.md` and `ARCHITECTURE.md` claimed hosted pages cannot reach the network by default;
  they can, and `CSP_CONNECT_SRC` is the opt-in restriction. The agent guide's extension allow
  list now includes the audio/video types the server has served all along.
- `.env.example` shipped `ARTIFACT_MAX_BYTES=100MB` as an active value while every document
  states the 300MB default; the limits are now commented examples of the real defaults.

### Licensing

- **Dual-licensed: Apache-2.0 OR MIT, at your option.** `LICENSE` became `LICENSE-APACHE` and
  `LICENSE-MIT` was added (root and `cli/`); package metadata says `(Apache-2.0 OR MIT)`.
  Contributions are accepted under both (CONTRIBUTING.md).

### Renamed

- **artifact-hub is now artifact-site.** The name collided with CNCF's Artifact Hub. Everything
  public-facing follows: the npm package `@artifact-site/cli` with the `artifact-site` command,
  MCP tools `artifact_site_*`, the agent guide `publish-to-artifact-site`, the CLI's config
  directory `~/.config/artifact-site`, the `ARTIFACT_SITE_*` environment overrides, the image
  `ghcr.io/lexmount/artifact-site`, container names, and the `X-Artifact-Site-Skill-Version`
  header. Nothing is lost on upgrade: the CLI still reads `~/.config/artifact-hub` and the
  `ARTIFACT_HUB_*` variables, API responses carry the old header name as well for one release,
  and the bundled database keeps its `artifact_hub` role and name (a rename there would orphan
  existing data). The first public release is 0.1.0.

### Removed

- Dark mode and the palette switch (Paper / Mineral / Ledger): one light theme, as designed.
- The "Paste HTML" entry on the home page; publish a file, a folder or a zip, or hand the agent line to an agent.

- Company-specific defaults (intranet hostname sniffing, vendor-specific S3 examples, internal
  addresses in the agent skill).
- The unfinished server-side build feature and its `ARTIFACT_BUILD*` settings (`ARTIFACT_BUILD`,
  `ARTIFACT_BUILD_NPM_REGISTRY`, `ARTIFACT_BUILD_TIMEOUT_MS`, `ARTIFACT_BUILD_MAX_SOURCE_BYTES`,
  `ARTIFACT_BUILD_MAX_SOURCE_FILES`, `ARTIFACT_BUILD_CONCURRENCY`, `ARTIFACT_BUILD_WORK_DIR`).
  Nothing consumed the detector or the switch; the variables are now ignored.
