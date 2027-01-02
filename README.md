<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/artifact-site-banner-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/artifact-site-banner.png">
    <img src="docs/assets/artifact-site-banner.png" alt="artifact-site — Publish, review, revise" width="1000">
  </picture>
</p>

<p align="center">
  <strong>English</strong> |
  <a href="docs/README.zh-CN.md">简体中文</a> |
  <a href="docs/README.ja.md">日本語</a> |
  <a href="docs/README.de.md">Deutsch</a> |
  <a href="docs/README.fr.md">Français</a> |
  <a href="docs/README.es.md">Español</a>
</p>

# Create with your team and any AI agent

Each teammate can use Codex, Claude Code, Google Antigravity, or any other agent. Publish pages, reports, and documents to **one shared space on your own server**.

When a teammate flags a number in a chart, you can switch agents to fix it. **The link stays the same. Comments and past versions stay with the work.**

Upload files directly or authorize an agent to publish via CLI or MCP.

**[Try online](https://yours.page)** · [Run locally](#run-locally) · [Review](#review-one-version-and-publish-the-next) · [Connect an agent](#connect-an-agent) · [File types](#what-you-can-publish) · [Deploy for a team](#deploy-for-a-team) · [Roadmap](#whats-available-and-whats-next)

## Why artifact-site?

| Your question | artifact-site | [Claude Artifacts](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them) | [ChatGPT Sites](https://learn.chatgpt.com/docs/sites) | PDF / ZIP | Static hosting |
| --- | --- | --- | --- | --- | --- |
| Which agents can I use? | **Any agent** via files, CLI or MCP | Claude or Claude Code | ChatGPT or Codex | Any file exporter | Any static site builder |
| Who can take over? | **Another agent you authorize**, at the same URL | A new [Claude Code session](https://code.claude.com/docs/en/artifacts) | An [invited editor](https://learn.chatgpt.com/docs/sites/publishing-and-sharing) | Anyone with a copy | Someone with deploy access |
| How do I review it? | **Mark text, images or PDF regions** | [Comment on the artifact](https://support.claude.com/en/articles/9547008-share-artifacts) | Test a private preview | Annotate a copy | Send the URL and notes |
| Which version opens? | **Latest or pinned**, per link | Last version published via Claude Code | The [deployed version](https://learn.chatgpt.com/docs/sites/managing-a-site) | The copy you sent | The live deployment |
| Who hosts my work? | **You**, with local or S3-compatible storage | Anthropic | OpenAI | Each recipient | Your chosen host |

<p align="center"><img src="docs/assets/review.gif" alt="Mia selects 42, types a comment in the sidebar and asks for a recount. The link opens v2 with 43, and the original v1 thread points to v2." width="880"></p>

<p align="center"><em>42 → 43 signups. The same link opens the correction. <a href="docs/assets/review-thread.png">See the original comment on v1</a>.</em></p>

Try it without Docker. Download the [sample report](docs/examples/trail-club.html) and drop it on [yours.page](https://yours.page). All data in the report is fictional.

## Run locally

You need Git, Make, Bash, Docker 24+ and Docker Compose 2.24+. On Windows, use WSL2 with Docker Desktop integration. Docker runs the app and PostgreSQL.

```bash
git clone https://github.com/lexmount/artifact-site.git
cd artifact-site
cp .env.example .env
make build up
```

1. **Publish without signing in.** Open [**http://127.0.0.1:4300**](http://127.0.0.1:4300). Upload the sample report [`docs/examples/trail-club.html`](docs/examples/trail-club.html) from your clone and keep the link.
2. **Correct the report.** In a copy of the HTML file, change September’s bar (`--n: 18`) and label (`<span>18</span>`) to 19. Change the total next to `id="count"` from 42 to 43.
3. **Check both versions.** In the same browser, open the report and choose **⋯ → Upload new version**. Upload the edited copy. Reload the original link to see **43**, then select **v1** in the version menu to see **42**.

The default configuration listens on localhost. Anyone who can reach it can upload. New work is private by default. `make down` stops the services and keeps your data. [Browser support](CONTRIBUTING.md#browser-support) · Chrome 133+ / Safari 17.4+

## Review one version and publish the next

**Invite a reviewer.** Comments require [sign-in](SELFHOST.md#sign-in). Sign in, upload the original report and grant a colleague comment access. Have them sign in, select **42** and click **Add comment** to ask “September had 19 signups. Can we update the total to 43?” Leave v1 for the agent to revise.

[Comments](docs/COMMENTS.md) stay attached to the original text, image or PDF region. A comment link alone gives no permission to edit or export the source.

**Share without listing.** If anyone with the link may read your report, choose **Sharing → Anyone** and leave **List in Discover** off. A forwarded link works too. Keep sensitive reports private.

<p align="center"><img src="docs/assets/demo.gif" alt="A reader cannot open the private report. The author allows anyone with the link to view it, leaves discovery off and the reader opens the report." width="880"></p>

| Reader's goal | What to do |
| --- | --- |
| Always open the latest report | Share the main link `/s/SLUG` with readers who have access. |
| Review exactly the draft you sent | Pin an independent comment link to that version. Each link has its own discussion. Revoke the link separately, even if you make the main link private. |
| Find the approved report while work continues | Mark the snapshot as [official](docs/OFFICIAL-VERSIONS.md). This leaves the latest version, pinned links and permissions unchanged. |
| Undo an update | Roll back from history. The earlier content becomes a new current version. |

## Connect an agent

Manual uploads need no integration. For direct publishing and updates, choose MCP or the CLI. Use an address the agent can reach. For a remote agent, `127.0.0.1` points to its own machine.

Start with **Copy prompt for agent** on your [home page](docs/assets/home.png). Setup instructions live at `/for-agents`. Your agent can read `/for-agents.md` or use the [agent skill](docs/AGENT-SKILLS.md).

### Revise a report with MCP

Use your server’s hostname in `https://reports.example.org/mcp`. Connect using OAuth or a personal token. [Inline previews](docs/MCP.md#inline-previews) · [Local stdio relay](docs/MCP.md#local-mcp-stdio)

Give the agent access to the thread and source, plus permission to edit. Send it the main link and this request.

> Read the September comment. If the report has changed since the review, stop and show me what changed. Otherwise correct the chart and total, publish at the same URL and link the revision to the comment. Leave the thread open for the reviewer.

The MCP tool `artifact_site_comment_result` links v2 to the v1 thread without replying or closing it.

### Publish from the CLI

Use Node 24+ and a server with OIDC sign-in. Substitute your server address and run these commands from the repository root. Skip `publish` if you already uploaded the report.

```bash
npm install -g @artifact-site/cli
artifact-site login --base https://reports.example.org
artifact-site publish docs/examples/trail-club.html
```

CLI and MCP publish privately by default. Check **Sharing** before sending the link.

<details>
<summary>Use the CLI to apply feedback without overwriting a newer version</summary>

Run these commands one at a time after a reviewer comments. Replace `SLUG` with the ID from `/s/SLUG` and `THREAD` with a `threadId` from the list. This lists open threads on the current version. Managers can add `--aggregate --all-versions` before `--` to include pinned links and earlier drafts.

```bash
artifact-site --json comments list --status open -- SLUG
artifact-site --json comments context -- SLUG THREAD
artifact-site --json export --out source.zip -- SLUG
unzip source.zip -d revised
```

Compare the thread’s `scope.versionId` with the export’s `versionId`. If they match, edit `revised/index.html` and replace `BASELINE` with that ID.

```bash
artifact-site update --expected-version BASELINE -- SLUG revised/index.html
```

If someone else published a change, export again and reconcile the two edits. Check the result at the original link.

</details>

<p align="center"><img src="docs/assets/agent.gif" alt="CLI example with placeholder IDs and abbreviated output. Read the comment, export the source and check the version on update. MCP links the revision to the thread." width="820"></p>

[CLI reference](cli/README.md) · [MCP tools](docs/MCP.md)

## What you can publish

Build web projects into static files before uploading. The server does not build your project or run its backend. Previews run in a sandboxed iframe without your hosting session. External APIs require an allowlist. [Runtime limits](src/content/publish-skill.md)

| Upload | What opens |
| --- | --- |
| A single HTML file | A sandboxed page. Edit the text visually or edit the source and save a new version. |
| A folder such as `dist/`, or a ZIP, RAR, 7z, TAR, TAR.GZ or TGZ archive | A root `index.html` or `index.htm` opens as the homepage. Otherwise you see a file directory. Choose **View files** to browse from the homepage. |
| PDF | A reader with page navigation and presentation mode. Search and text extraction depend on a text layer. Scans have no automatic OCR. |
| Word or PowerPoint | The original is available for download. Enable Gotenberg for an inline PDF preview. |

Replace a folder or archive as a whole. The [default archive limit](SELFHOST.md#file-packages-and-the-archive-reader) is 100 MiB compressed. Downloading the original archive or exporting a source ZIP requires source access.

<p align="center"><img src="docs/assets/pdf-review.png" alt="A reviewer marks the May bar on a PDF chart and asks whether the new express service started that month." width="880"></p>

**Your library and Explore.** Only three of the five items below are publicly listed. The private PDF and the link-only report stay in the library.

<p align="center"><img src="docs/assets/library.gif" alt="Find the private PDF, switch from list to grid and open Explore to see the three listed pages." width="880"></p>

Search titles in either view. In your library, organize work into folders or change sharing in bulk. Use the API, CLI or MCP to search indexed text you have access to.

## Deploy for a team

1. Configure HTTPS and set `ARTIFACT_PUBLIC_URL` in [`.env`](.env.example). Before exposing the service, set `ARTIFACT_CREATE_POLICY=login` with OIDC for users or `token` for automation. Check the configuration with `make doctor`.
2. Start with [one host](SELFHOST.md), PostgreSQL and local files. Enable `ARTIFACT_WITH_GOTENBERG=on` for Office previews. Set quotas and test backups before sharing the service.
3. For [multiple replicas](DEPLOY.md), use external PostgreSQL and shared S3-compatible storage. On AWS, see [S3 and RDS with IAM](SELFHOST.md#run-on-aws-with-iam-identities).

[Access control](docs/RBAC.md) · [Architecture](ARCHITECTURE.md) · [Security and reporting](SECURITY.md)

## What's available and what's next

This guide follows `main`. You can already find versions by number and reply from a discussion card. See the [changelog](CHANGELOG.md) for your release.

Side-by-side version comparison and browser search across report text are [roadmap proposals](ROADMAP.md).

<p align="center">
  <a href="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml"><img src="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="#license"><img src="https://img.shields.io/badge/license-Apache--2.0%20OR%20MIT-blue.svg" alt="License: Apache-2.0 OR MIT"></a>
  <a href=".nvmrc"><img src="https://img.shields.io/badge/node-%E2%89%A5%2024-brightgreen.svg" alt="Node 24"></a>
  <a href="ROADMAP.md"><img src="https://img.shields.io/badge/roadmap-what's%20next-8a5a2b.svg" alt="Roadmap"></a>
  <a href="https://www.npmjs.com/package/@artifact-site/cli"><img src="https://img.shields.io/npm/v/@artifact-site/cli" alt="npm"></a>
  <a href="https://github.com/lexmount/artifact-site/releases/latest"><img src="https://img.shields.io/github/v/release/lexmount/artifact-site" alt="GitHub Release"></a>
</p>

## Contributing

Start with the [development and testing guide](CONTRIBUTING.md). [Report a bug](https://github.com/lexmount/artifact-site/issues) or [discuss a workflow](https://github.com/lexmount/artifact-site/discussions).

## License

Licensed under either of

- Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE))
- MIT license ([LICENSE-MIT](LICENSE-MIT))

at your option. Unless you explicitly state otherwise, any contribution intentionally submitted for inclusion in this project by you shall be dual-licensed as above, without any additional terms or conditions.

© 2025–2026 LexMount. Third-party components are listed in [NOTICE](NOTICE).
