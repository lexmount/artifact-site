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

# Share and review AI-generated pages and reports

**artifact-site** is a self-hosted home for interactive reports, static sites and documents from any tool or AI agent. Send one link. A teammate can select a number on the page, and you or your agent can fix it without losing the original discussion.

[Try the hosted version](https://yours.lexmount.com/artifact-site) · [Run locally](#run-locally) · [Connect an agent](#connect-an-agent) · [Deploy for a team](#deploy-for-a-team) · [Roadmap](#whats-available-and-whats-next)

<p align="center"><img src="docs/assets/review.gif" alt="Mia selects 42 in the report. At the author's request an agent publishes 43 at the same URL. The v1 thread records the correction in v2." width="880"></p>

<p align="center"><em>Two signed-in accounts, one missed signup. The reviewer flags <strong>42</strong>. The author asks an agent to publish <strong>43</strong> with the CLI and record v2 on the original thread via MCP.</em></p>

## What happens when a number changes?

| How you share | How reviewers check the correction |
| --- | --- |
| **artifact-site** | Review the live page in context. The main link opens the revision. A separate link can stay on the draft with its own discussion. |
| PDF or ZIP attachment | A convenient offline copy. Mark up the PDF or describe the change, send a replacement and agree which file is final. |
| Static hosting | A good fit for an existing build pipeline. Redeploy at the same URL. Review history depends on the tools you connect. |

## Run locally

You'll need Git, Make, Bash, Docker 24+ and Docker Compose 2.24+. On Windows, use WSL2 with Docker Desktop integration. These commands clone the repository, build an image that includes Node and start the app with a local PostgreSQL database.

```bash
git clone https://github.com/lexmount/artifact-site.git
cd artifact-site
cp .env.example .env
make build up
```

Open **[http://127.0.0.1:4300](http://127.0.0.1:4300)**. Drag in the [Trail Club report](docs/examples/trail-club.html) from your clone and confirm the upload. The sample is a single HTML file with fictional data.

**Try a revision without signing in.** In the HTML, change September’s value and bar from 18 to 19 and the total from 42 to 43. In the same browser, upload a new version of this site. Refresh the original link, then choose v1 to see 42 again. Writing a comment requires a signed-in account, even for the uploader.

The example configuration listens on this computer only. Anyone who can reach it can publish, and new sites are private by default. Set up access before inviting others. `make down` stops the services and keeps the data. [Browser support](CONTRIBUTING.md#browser-support) · Chrome 133+ / Safari 17.4+

Anonymous uploads on the hosted service expire after a few days. Sign in before uploading to keep your work.

## What you can publish

| Upload | What opens |
| --- | --- |
| A single HTML file | A sandboxed page. Edit the text visually or edit the source and save a new version. |
| A folder such as `dist/`, or a ZIP, RAR, 7z, TAR, TAR.GZ or TGZ archive | A root `index.html` or `index.htm` opens automatically, including inside a single enclosing folder. Otherwise you get a file directory. **View files** lets you switch from the homepage to the directory. |
| PDF | A reader with page navigation and presentation mode. Search and text extraction depend on a text layer. Scans have no automatic OCR. |
| Word or PowerPoint | The original is available for download. Enable Gotenberg for an inline PDF preview. |

<p align="center"><img src="docs/assets/pdf-review.png" alt="A reviewer marks the May bar on a PDF chart and asks whether a new express service explains the rise." width="880"></p>

Build web projects into static files first. The server runs no project build or application backend. Previews run in a sandboxed iframe without the hosting session. External API access requires an allowlist. See the [runtime guide](src/content/publish-skill.md).

Replace a folder or archive as a whole. The [default archive limit](SELFHOST.md#file-packages-and-the-archive-reader) is 100 MiB compressed. Downloading the original archive or exporting a source ZIP requires source access.

## Review one version and publish the next

**Try a team review instead.** On a server with sign-in configured, sign in and publish a fresh copy of the original report. Let a second signed-in reviewer with commenting permission select **42** on the main page and ask for a correction. Leave v1 in place until you or your agent has read the comment.

<p align="center"><img src="docs/assets/demo.gif" alt="A reader cannot open the private report. The author allows anyone with the link to view it, leaves discovery off and the reader opens the report." width="880"></p>

Suppose the numbers in a quarterly report are still changing. Choose the link according to what the reader needs to see.

| Reader's goal | What to do |
| --- | --- |
| Always open the latest report | Share the main link `/s/SLUG`. In **Sharing**, choose **Anyone** for link access (`unlisted`). Turn on **List in Discover** for public listings (`public`). |
| Review exactly the draft you sent | Create an independent comment link pinned to that version. Each independent link has its own discussion. Revoke it separately, even if you make the main link private. |
| Find the approved report while work continues | Mark the snapshot as [official](docs/OFFICIAL-VERSIONS.md). This leaves the latest version, pinned links and permissions unchanged. |
| Undo an update | Roll back from history. The earlier content becomes a new current version. |

Reviewers with comment access can select text, point to an image or mark a region on a PDF page. Replies, mentions and inbox notifications keep the conversation together. [Comments](docs/COMMENTS.md) retain their original version and location.

Organize work in folders. The directory searches titles. Use the API, CLI or MCP to search indexed text across work you can access. A comment link alone grants neither source access nor editing rights.

## Connect an agent

Give the agent a server address it can reach. A remote agent cannot reach your laptop through `127.0.0.1`.

- **Guide or skill** — Open `/for-agents` on your server for setup instructions. An agent can read `/for-agents.md` directly or install the [agent skill](docs/AGENT-SKILLS.md).
- **MCP** — Connect to `https://reports.example.org/mcp` using your own hostname. Remote clients can use OAuth or a personal token. Compatible clients can show [inline previews](docs/MCP.md#inline-previews) when enabled. The CLI also provides a [local stdio relay](docs/MCP.md#local-mcp-stdio).
- **CLI** — Use Node 24+ and the address of a deployment with OIDC sign-in for the example below.

For the signed-in example, give an authorized MCP agent the main link and this request. It needs access to the discussion and source, plus permission to edit.

> Read the comment about September and check it against the latest version. If someone has published since the review, stop and show me the differences. Otherwise update the chart and total, publish at the same URL and link the new version to the thread. Leave it open for review.

The MCP tool `artifact_site_comment_result` records which version addressed the feedback. Replying and closing the thread are separate actions.

**Prefer the CLI?** Run these commands from the repository root. Skip the publish command if you already have a report. For a new report, share it and collect feedback before listing comments.

```bash
npm install -g @artifact-site/cli
artifact-site login --base https://reports.example.org
artifact-site publish docs/examples/trail-club.html
```

CLI and MCP publish privately by default. To let anyone with the main link view the site, use `artifact-site visibility SLUG unlisted` or set visibility to `unlisted` with `artifact_site_set_visibility`.

To work from feedback, replace `SLUG` with the site identifier and `THREAD` with an ID from the list. The first command lists open discussions on the current version by default. Site managers can add `--aggregate --all-versions` to the list command to include feedback from pinned links and earlier drafts.

```bash
artifact-site comments list SLUG --status open --json
artifact-site comments context SLUG THREAD --json
artifact-site export SLUG --out source.zip --json
```

Check the version the reviewer saw. Unpack the latest export into `revised/`, make the change and use the export's `versionId` for `BASELINE`.

```bash
artifact-site update SLUG revised/ --expected-version BASELINE
```

<p align="center"><img src="docs/assets/agent.gif" alt="CLI walkthrough with example IDs and abbreviated output. Read the comment, export the source and check the version before publishing." width="820"></p>

If someone published in the meantime, fetch the latest version and reconcile the changes. Open the main link to verify the update. [CLI reference](cli/README.md) · [MCP tools](docs/MCP.md)

## Deploy for a team

1. Set `ARTIFACT_PUBLIC_URL` and the publishing policy in [`.env`](.env.example), then configure HTTPS. Choose `login` with OIDC for accounts or `token` for automation. Check the plan with `make doctor`.
2. Start with [one host](SELFHOST.md), PostgreSQL and local files. Enable `ARTIFACT_WITH_GOTENBERG=on` for Office previews. Set quotas and test backups before sharing the service.
3. For [multiple replicas](DEPLOY.md), use external PostgreSQL and shared S3-compatible storage. On AWS, see [S3 and RDS with IAM](SELFHOST.md#run-on-aws-with-iam-identities).

[Access control](docs/RBAC.md) · [Architecture](ARCHITECTURE.md) · [Security and reporting](SECURITY.md)

<p align="center">
  <a href="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml"><img src="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="#license"><img src="https://img.shields.io/badge/license-Apache--2.0%20OR%20MIT-blue.svg" alt="License: Apache-2.0 OR MIT"></a>
  <a href=".nvmrc"><img src="https://img.shields.io/badge/node-%E2%89%A5%2024-brightgreen.svg" alt="Node 24"></a>
  <a href="ROADMAP.md"><img src="https://img.shields.io/badge/roadmap-what's%20next-8a5a2b.svg" alt="Roadmap"></a>
  <a href="https://www.npmjs.com/package/@artifact-site/cli"><img src="https://img.shields.io/npm/v/@artifact-site/cli" alt="npm"></a>
  <a href="https://github.com/lexmount/artifact-site/releases/latest"><img src="https://img.shields.io/github/v/release/lexmount/artifact-site" alt="GitHub Release"></a>
</p>

## What's available and what's next

This guide follows `main`. Check the [changelog](CHANGELOG.md) against your installed server and CLI versions. Recent changes include folder homepages, optional MCP Apps previews, AWS IAM support, PDF compatibility in older webviews, narrow-screen uploads and comment positioning after a tab resumes.

The [roadmap](ROADMAP.md) covers proposed improvements to large uploads and review across versions, including side-by-side comparisons. These are proposals with no release date.

## Contributing

Start with the [development and testing guide](CONTRIBUTING.md). [Report a bug](https://github.com/lexmount/artifact-site/issues) or [discuss a workflow](https://github.com/lexmount/artifact-site/discussions).

## License

Licensed under either of

- Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE))
- MIT license ([LICENSE-MIT](LICENSE-MIT))

at your option. Unless you explicitly state otherwise, any contribution intentionally submitted for inclusion in this project by you shall be dual-licensed as above, without any additional terms or conditions.

© 2025–2026 LexMount. Third-party components are listed in [NOTICE](NOTICE).
