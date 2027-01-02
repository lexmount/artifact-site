<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/artifact-site-banner-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/artifact-site-banner.png">
    <img src="assets/artifact-site-banner.png" alt="artifact-site — 发布、评审与修订" width="1000">
  </picture>
</p>

<p align="center">
  <a href="../README.md">English</a> |
  <strong>简体中文</strong> |
  <a href="README.ja.md">日本語</a> |
  <a href="README.de.md">Deutsch</a> |
  <a href="README.fr.md">Français</a> |
  <a href="README.es.md">Español</a>
</p>

# 用你最顺手的 AI Agent，和伙伴一起创作

你用 Codex，伙伴用 Claude Code、Google Antigravity 或其他任何 Agent。大家的网页、报告和文档，都能放在**同一个协作空间**里。

伙伴在图表上标出有误的数字，你可以换个 Agent 接着改。**链接不变，批注和历史版本都在。**

在自己的服务器上部署 artifact-site。直接上传文件，或授权 Agent 通过 CLI 或 MCP 发布。

**[在线体验](https://yours.page)** · [本地运行](#本地运行) · [评审与更新](#评审与更新) · [接入 Agent](#接入-agent) · [支持的格式](#可以发布什么) · [团队部署](#团队部署) · [路线图](#近期更新与后续计划)

## 为什么选 artifact-site？

| 功能差异 | artifact-site | [Claude Artifacts](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them) | [ChatGPT Sites](https://learn.chatgpt.com/docs/sites) | PDF / ZIP | 静态托管 |
| --- | --- | --- | --- | --- | --- |
| 能用哪个 Agent？ | **任意 Agent**，可上传文件或接入 CLI / MCP | Claude、Claude Code | ChatGPT、Codex | 能导出文件的工具 | 能生成静态站的工具 |
| 谁能接着改？ | **你授权的其他 Agent**，沿用原链接 | 新的 [Claude Code 会话](https://code.claude.com/docs/en/artifacts) | [受邀编辑者](https://learn.chatgpt.com/docs/sites/publishing-and-sharing) | 拿到副本的人 | 有部署权限的人 |
| 怎么评审？ | **标注文字、图片或 PDF 区域** | [在作品上评论](https://support.claude.com/en/articles/9547008-share-artifacts) | 在私有预览中测试 | 在副本上批注 | 另发链接和意见 |
| 看哪一版？ | **始终看最新版，或锁定某一版** | Claude Code 最近发布的版本 | [已部署的版本](https://learn.chatgpt.com/docs/sites/managing-a-site) | 收到的副本 | 当前上线版 |
| 谁来托管？ | **你自己**，用本地或 S3 兼容存储 | Anthropic | OpenAI | 收件人保管副本 | 自选托管商 |

<p align="center"><img src="assets/review.zh-CN.gif" alt="小陈选中 42，在侧栏提出修改意见。原链接打开第 2 版，显示 43。第 1 版的批注下方标出了关联的修订版。" width="880"></p>

<p align="center"><em>报名人数从 42 改到 43，原链接打开新版，<a href="assets/review-thread.zh-CN.png">初稿的批注</a>仍在。</em></p>

想先试试？下载[示例季报](examples/trail-club.zh-CN.html)，拖到 [yours.page](https://yours.page) 即可。报告里的数据都是虚构的。

## 本地运行

准备好 Git、Make、Bash、Docker 24+ 和 Docker Compose 2.24+。Windows 用户请在 WSL2 中启用 Docker Desktop 集成。应用和 PostgreSQL 都在容器里运行。

```bash
git clone https://github.com/lexmount/artifact-site.git
cd artifact-site
cp .env.example .env
make build up
```

1. **免登录发布。** 打开 [**http://127.0.0.1:4300**](http://127.0.0.1:4300)，上传仓库里的徒步社季报 [`docs/examples/trail-club.zh-CN.html`](examples/trail-club.zh-CN.html)，记下报告链接。
2. **修正报名人数。** 复制一份 HTML 文件，把 9 月的柱高 `--n: 18` 和标签 `<span>18</span>` 中的 18 都改为 19，再把 `id="count"` 后的总数从 42 改为 43。
3. **核对两个版本。** 用同一个浏览器打开报告，点「⋯ → 上传新版本」，上传改好的副本。刷新原链接应看到 **43**，再从版本菜单选 **v1**，就能看到原来的 **42**。

默认配置只监听本机，能连上服务的人都可以上传，新作品默认私有。`make down` 停止服务并保留数据。[浏览器要求](../CONTRIBUTING.md#browser-support) · Chrome 133+ / Safari 17.4+

## 评审与更新

**请同事评审。** 评审双方都需要[登录](../SELFHOST.md#sign-in)。上传原始报告，给同事评论权限。请对方选中 **42**，点「添加评论」，写下「9 月有 19 人报名，总数改成 43 好吗？」先保留 v1，下一节让 Agent 接着改。

[批注](COMMENTS.md)会保留在原版本的文字、图片或 PDF 区域上。单凭评论链接不能编辑作品或导出源码。

**凭链接访问。** 在「分享设置」中选「任何人」，关闭「展示到发现页」。这样报告不会出现在发现页，但链接转发后仍能打开。敏感报告请保持私有。

<p align="center"><img src="assets/demo.zh-CN.gif" alt="收件人最初无法打开私有报告。作者把分享范围改为任何人，保持展示到发现页关闭，收件人再打开链接就能看到报告。" width="880"></p>

| 想让对方做什么 | 推荐做法 |
| --- | --- |
| 每次打开都看最新版 | 把主链接 `/s/SLUG` 发给有访问权限的读者。 |
| 只评审发出的那一版 | 创建独立评论链接并锁定版本。每条链接有自己的讨论区。主链接改回私有后，独立链接仍需单独撤销。 |
| 继续修订时能找到已确认的版本 | 将它标为[正式版](OFFICIAL-VERSIONS.md)。最新版、固定链接和权限都不变。 |
| 撤回一次更新 | 从历史记录中回滚。系统会把旧内容保存为新的当前版本。 |

## 接入 Agent

手动上传无需配置 Agent。要让它直接发布和修订，选 MCP 或 CLI 即可。请提供 Agent 能访问的服务地址。远程 Agent 无法通过 `127.0.0.1` 访问你的电脑。

在实例[首页](assets/home.zh-CN.png)点「复制提示词给 Agent」。你可以在 `/for-agents` 查看接入步骤，也可以让 Agent 读取 `/for-agents.md` 或安装 [Agent 技能](AGENT-SKILLS.md)。

### 通过 MCP 让 Agent 按批注改稿

将 `https://reports.example.org/mcp` 中的域名替换成自己的域名，通过 OAuth 或个人令牌授权。[内嵌预览](MCP.md#inline-previews) · [本地 stdio 转接](MCP.md#local-mcp-stdio)

把报告主链接和这段话发给 Agent。它需要能读取讨论和源码，并有权编辑作品。

> 请看 9 月报名人数的批注。如果评审后有人更新了报告，先停下来告诉我改了什么。否则请修正图表和总数，发布到原链接，把新版关联到这条批注。保留讨论，等评审人确认。

Agent 可用 MCP 工具 `artifact_site_comment_result` 把 v2 关联到 v1 的批注。这个操作不会代发回复，也不会关闭讨论。

### 通过 CLI 发布

下例需要 Node 24+ 和已配置 OIDC 登录的实例。在仓库根目录运行，记得替换服务地址。如果已经上传了报告，跳过 `publish`。

```bash
npm install -g @artifact-site/cli
artifact-site login --base https://reports.example.org
artifact-site publish docs/examples/trail-club.zh-CN.html
```

CLI 和 MCP 新发布的作品默认私有。发链接前，先检查「分享设置」。

<details>
<summary>用 CLI 按批注修订，避免覆盖别人刚发布的版本</summary>

收到批注后，逐条运行命令。把 `SLUG` 换成主链接 `/s/SLUG` 中的作品标识，`THREAD` 换成第一条命令返回的 `threadId`。这里列出当前版本未解决的讨论。作品管理者可在 `--` 前加 `--aggregate --all-versions`，一并查看固定链接和旧版本上的反馈。

```bash
artifact-site --json comments list --status open -- SLUG
artifact-site --json comments context -- SLUG THREAD
artifact-site --json export --out source.zip -- SLUG
unzip source.zip -d revised
```

对照批注的 `scope.versionId` 和导出结果的 `versionId`。两者一致时，修改 `revised/index.html`，把 `BASELINE` 换成这个 ID。

```bash
artifact-site update --expected-version BASELINE -- SLUG revised/index.html
```

如果有人先发布了新版，重新导出并核对双方的改动，再合并更新。最后打开原链接检查结果。

</details>

<p align="center"><img src="assets/agent.zh-CN.gif" alt="CLI 示例使用占位标识，输出已节选。读取评论、导出源码、校验版本并更新，再通过 MCP 关联修订版。" width="820"></p>

[CLI 命令](../cli/README.md) · [MCP 工具](MCP.md)

## 可以发布什么

Web 项目请先构建成静态文件。服务器不会替你构建项目或运行应用后端。预览使用隔离的 iframe，无法读取平台登录会话。访问外部 API 需要配置允许列表。[运行限制](../src/content/publish-skill.md)

| 上传内容 | 打开后会看到什么 |
| --- | --- |
| 单个 HTML 文件 | 在沙箱内预览网页。可以直接改文字或编辑源码，保存为新版本。 |
| `dist/` 等文件夹，或 ZIP、RAR、7z、TAR、TAR.GZ、TGZ 压缩包 | 根目录有 `index.html` 或 `index.htm` 时打开首页，否则显示文件目录。从首页点「查看文件」也能浏览目录。 |
| PDF | 在线翻页或演示。文本搜索和提取需要文档带有文字层，扫描件不会自动做 OCR。 |
| Word 或 PowerPoint | 可下载原件。启用 Gotenberg 后可在线预览转换出的 PDF。 |

文件夹和压缩包按完整版本替换。[压缩包默认上限](../SELFHOST.md#file-packages-and-the-archive-reader)为压缩后 100 MiB。下载原压缩包或导出源码 ZIP 需要源码导出权限。

<p align="center"><img src="assets/pdf-review.zh-CN.png" alt="评审人在 PDF 里框选 5 月的柱子，询问当月是否开通了新快线。" width="880"></p>

**作品库与发现页。** 下图的 5 件作品中，只有 3 件在发现页公开展示。私有 PDF 和仅凭链接访问的报告仍放在作品库里。

<p align="center"><img src="assets/library.zh-CN.gif" alt="从列表筛出私有 PDF，再切到网格视图。发现页只展示 3 个公开页面。" width="880"></p>

两处都能按标题搜索。作品库还支持文件夹归档和批量调整分享设置。要搜正文，可通过 API、CLI 或 MCP 检索有权访问且已建立索引的内容。

## 团队部署

1. 对外开放前配置 HTTPS，在 [`.env`](../.env.example) 中设置 `ARTIFACT_PUBLIC_URL`。把 `ARTIFACT_CREATE_POLICY` 从 `open` 改成 `login` 并配置 OIDC 登录。仅供自动化发布时可用 `token`。运行 `make doctor` 检查配置。
2. 从[单机部署](../SELFHOST.md)开始，使用 PostgreSQL 和本地文件存储。需要预览 Office 文档时，设置 `ARTIFACT_WITH_GOTENBERG=on`。开放给团队前先配置配额并验证备份。
3. [多副本部署](../DEPLOY.md)使用外部 PostgreSQL 和共享的 S3 兼容存储。在 AWS 上可参考[通过 IAM 访问 S3 和 RDS](../SELFHOST.md#run-on-aws-with-iam-identities)。

[权限管理](RBAC.md) · [系统架构](../ARCHITECTURE.md) · [安全设计与问题报告](../SECURITY.md)

## 近期更新与后续计划

本文跟随 `main` 更新。现在可以按编号查找历史版本，也可以直接在讨论卡片里回复。各版本的功能请查看[变更日志](../CHANGELOG.md)。

版本并排比较、在浏览器中搜索多份报告的正文仍是[路线图](../ROADMAP.md)上的提案。

<p align="center">
  <a href="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml"><img src="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="#协议"><img src="https://img.shields.io/badge/license-Apache--2.0%20OR%20MIT-blue.svg" alt="协议：Apache-2.0 OR MIT"></a>
  <a href="../.nvmrc"><img src="https://img.shields.io/badge/node-%E2%89%A5%2024-brightgreen.svg" alt="Node 24"></a>
  <a href="../ROADMAP.md"><img src="https://img.shields.io/badge/roadmap-what's%20next-8a5a2b.svg" alt="路线图"></a>
  <a href="https://www.npmjs.com/package/@artifact-site/cli"><img src="https://img.shields.io/npm/v/@artifact-site/cli" alt="npm"></a>
  <a href="https://github.com/lexmount/artifact-site/releases/latest"><img src="https://img.shields.io/github/v/release/lexmount/artifact-site" alt="GitHub Release"></a>
</p>

## 参与贡献

先阅读[开发与测试指南](../CONTRIBUTING.md)。欢迎[报告问题](https://github.com/lexmount/artifact-site/issues)，或在[讨论区](https://github.com/lexmount/artifact-site/discussions)分享使用场景。

## 协议

以下两种协议任选其一：

- Apache License 2.0（[LICENSE-APACHE](../LICENSE-APACHE)）
- MIT License（[LICENSE-MIT](../LICENSE-MIT)）

除非你另有声明，你有意提交给本项目的任何贡献都按上述双协议授权，不附加其他条款。

© 2025–2026 LexMount。第三方组件见 [NOTICE](../NOTICE)。
