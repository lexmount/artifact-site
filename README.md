<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/artifact-site-banner-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/artifact-site-banner.png">
    <img src="docs/assets/artifact-site-banner.png" alt="artifact-site — A shared home for AI-generated pages and documents, on your own server. Open source, self-hosted, agent-ready." width="1000">
  </picture>
</p>

<h1 align="center">artifact-site</h1>

<p align="center">
  <strong>English</strong> |
  <a href="docs/README.zh-CN.md">简体中文</a> |
  <a href="docs/README.ja.md">日本語</a> |
  <a href="docs/README.de.md">Deutsch</a> |
  <a href="docs/README.fr.md">Français</a> |
  <a href="docs/README.es.md">Español</a>
</p>

<p align="center">
  <a href="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml"><img src="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="#license"><img src="https://img.shields.io/badge/license-Apache--2.0%20OR%20MIT-blue.svg" alt="License: Apache-2.0 OR MIT"></a>
  <a href=".nvmrc"><img src="https://img.shields.io/badge/node-%E2%89%A5%2024-brightgreen.svg" alt="Node 24"></a>
  <a href="ROADMAP.md"><img src="https://img.shields.io/badge/roadmap-what's%20next-8a5a2b.svg" alt="Roadmap"></a>
  <a href="https://www.npmjs.com/package/@artifact-site/cli"><img src="https://img.shields.io/npm/v/@artifact-site/cli" alt="npm"></a>
  <a href="https://github.com/lexmount/artifact-site/releases/latest"><img src="https://img.shields.io/github/v/release/lexmount/artifact-site" alt="GitHub Release"></a>
</p>

**Publish a page or document once. Keep the same link as you revise it.**

artifact-site is a self-hosted workspace for the pages and documents you create with AI agents or your own tools. Drop in a dashboard, a static site or a PDF. A reviewer can comment directly on a chart. Give an agent the discussion and the original version, then publish the revised report at the same address.

[Try the hosted version](https://yours.lexmount.com/artifact-site) · [Run locally](#run-locally) · [Connect an agent](#connect-an-agent) · [Deploy for a team](#deploy-for-a-team) · [Roadmap](#whats-available-and-whats-next)

Anonymous uploads on the hosted service expire after a few days. Sign in before uploading to keep your work.

<p align="center"><img src="docs/assets/demo.gif" alt="Uploading a dashboard, opening its preview and copying the link from Sharing" width="820"></p>

## Run locally

You'll need Git, Make, Bash, Docker 24+ and Docker Compose 2.24+. On Windows, use WSL2 with Docker Desktop integration. These commands clone the repository, build an image that includes Node and start the app with a local PostgreSQL database.

```bash
git clone https://github.com/lexmount/artifact-site.git
cd artifact-site
cp .env.example .env
make build up
```

Open **[http://127.0.0.1:4300](http://127.0.0.1:4300)** and drop in a file. If you need a sample, run this command and upload `report.html`.

```bash
echo '<!doctype html><meta charset="utf-8"><title>Report</title><h1>42 signups</h1>' > report.html
```

Change `42` to `43` and upload a new version **on the same site**. Reopen the original link, then check version history for the first draft.

The example configuration listens on this computer only. Anyone who can reach it can publish, and new sites are private by default. Set up access before inviting others. `make down` stops the services and keeps the data. [Browser support](CONTRIBUTING.md#browser-support) · Chrome 133+ / Safari 17.4+

## What you can publish

| Upload | What opens |
| --- | --- |
| A single HTML file | A sandboxed page. Edit the text visually or edit the source and save a new version. |
| A folder such as `dist/`, or a ZIP, RAR, 7z, TAR, TAR.GZ or TGZ archive | A root `index.html` or `index.htm` opens automatically, including inside a single enclosing folder. Otherwise you get a file directory. **View files** lets you switch from the homepage to the directory. |
| PDF | A reader with page navigation and presentation mode. Search and text extraction depend on a text layer. Scans have no automatic OCR. |
| Word or PowerPoint | The original is available for download. Enable Gotenberg for an inline PDF preview. |

Build web projects into static files first. The server runs no project build or application backend. Previews run in a sandboxed iframe without the hosting session. External API access requires an allowlist. See the [runtime guide](src/content/publish-skill.md).

Replace a folder or archive as a whole. The [default archive limit](SELFHOST.md#file-packages-and-the-archive-reader) is 100 MiB compressed. Downloading the original archive or exporting a source ZIP requires source access.

## Review one version and publish the next

Suppose the numbers in a quarterly report are still changing. Choose the link according to what the reader needs to see.

| Reader's goal | What to do |
| --- | --- |
| Always open the latest report | Share the main link, `/s/SLUG`. **Unlisted** allows link access. **Public** also allows discovery. |
| Review exactly the draft you sent | Create an independent comment link pinned to that version. Each independent link has its own discussion. Revoke it separately, even if you make the main link private. |
| Find the approved report while work continues | Mark the snapshot as [official](docs/OFFICIAL-VERSIONS.md). This leaves the latest version, pinned links and permissions unchanged. |
| Undo an update | Roll back from history. The earlier content becomes a new current version. |

Reviewers with comment access can select text, point to an image or mark a region on a PDF page. Replies, mentions and inbox notifications keep the conversation together. [Comments](docs/COMMENTS.md) retain their original version and location.

Use folders to organize work and full-text search to find it again. Search respects access permissions. A comment link alone grants no source or editing rights.

## Connect an agent

Give the agent a server address it can reach. A remote agent cannot reach your laptop through `127.0.0.1`.

- **Guide or skill** — Open `/for-agents` on your server for setup instructions. An agent can read `/for-agents.md` directly or install the [agent skill](docs/AGENT-SKILLS.md).
- **MCP** — Connect to `https://reports.example.org/mcp` using your own hostname. Remote clients can use OAuth or a personal token. Compatible clients can show [inline previews](docs/MCP.md#inline-previews) when enabled. The CLI also provides a [local stdio relay](docs/MCP.md#local-mcp-stdio).
- **CLI** — Use Node 24+ and the address of a deployment with OIDC sign-in for the example below.

```bash
npm install -g @artifact-site/cli
artifact-site login --base https://reports.example.org
artifact-site publish dist/ --title "Quarterly report"
```

CLI and MCP publish privately by default. To let anyone with the main link view the site, use `artifact-site visibility SLUG unlisted` or set visibility to `unlisted` with `artifact_site_set_visibility`.

<details>
<summary>Watch an agent publish a folder</summary>

<p align="center"><img src="docs/assets/agent.gif" alt="A coding agent publishing a build folder with the CLI and returning a link" width="820"></p>

</details>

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

If someone published in the meantime, fetch the latest version and reconcile the changes. Open the main link to verify the update. [CLI reference](cli/README.md) · [MCP tools](docs/MCP.md)

## Deploy for a team

1. Set `ARTIFACT_PUBLIC_URL` and the publishing policy in [`.env`](.env.example), then configure HTTPS. Choose `login` with OIDC for accounts or `token` for automation. Check the plan with `make doctor`.
2. Start with [one host](SELFHOST.md), PostgreSQL and local files. Enable `ARTIFACT_WITH_GOTENBERG=on` for Office previews. Set quotas and test backups before sharing the service.
3. For [multiple replicas](DEPLOY.md), use external PostgreSQL and shared S3-compatible storage. On AWS, see [S3 and RDS with IAM](SELFHOST.md#run-on-aws-with-iam-identities).

[Access control](docs/RBAC.md) · [Architecture](ARCHITECTURE.md) · [Security and reporting](SECURITY.md)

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
