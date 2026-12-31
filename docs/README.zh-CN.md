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

<p align="center">
  <a href="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml"><img src="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="#协议"><img src="https://img.shields.io/badge/license-Apache--2.0%20OR%20MIT-blue.svg" alt="协议：Apache-2.0 OR MIT"></a>
  <a href="../.nvmrc"><img src="https://img.shields.io/badge/node-%E2%89%A5%2024-brightgreen.svg" alt="Node 24"></a>
  <a href="../ROADMAP.md"><img src="https://img.shields.io/badge/roadmap-what's%20next-8a5a2b.svg" alt="路线图"></a>
  <a href="https://www.npmjs.com/package/@artifact-site/cli"><img src="https://img.shields.io/npm/v/@artifact-site/cli" alt="npm"></a>
  <a href="https://github.com/lexmount/artifact-site/releases/latest"><img src="https://img.shields.io/github/v/release/lexmount/artifact-site" alt="GitHub Release"></a>
</p>

# 从初稿到定稿，始终用同一个链接

**artifact-site** 是一个可以自己部署的网页和文档协作空间。把你或 AI Agent 做好的报告发出来，评审人直接圈出有问题的数字。Agent 能读到原文和讨论，改好后把新版发回原链接。

[试用云端版](https://yours.lexmount.com/artifact-site) · [本地运行](#本地运行) · [接入 Agent](#接入-agent) · [团队部署](#团队部署) · [路线图](#近期更新与后续计划)

<p align="center"><img src="assets/review.zh-CN.gif" alt="评审人选中报名人数 42 并留言，Agent 修订为 43 后，仍能在版本菜单里打开两版报告。" width="900"></p>

<p align="center"><em>徒步社漏算了一位报名者。总数从 42 改成 43，原来的批注仍留在第一版。</em></p>

## 发附件、部署静态站，还是用 artifact-site？

| 分享方式 | 适合的场景 | 报告里有个数字要改，接下来怎么办？ |
| --- | --- | --- |
| **artifact-site** | 多人评审、持续修订 | 直接选中数字讨论，改好后更新原链接。固定版本链接仍能查看初稿。 |
| PDF 或 ZIP 附件 | 一次性交付 | 在回复里引用原数字，保留旧附件，再发一份修订稿。 |
| 静态网站 | 发布构建好的站点 | 发网址和截图说明位置，重新部署网站。保留上次构建的文件方便对照。 |

## 本地运行

准备好 Git、Make、Bash、Docker 24+ 和 Docker Compose 2.24+。Windows 用户可在已启用 Docker Desktop 集成的 WSL2 中执行。下面的命令从全新仓库构建镜像，自动准备 Node 环境并启动本地 PostgreSQL。

```bash
git clone https://github.com/lexmount/artifact-site.git
cd artifact-site
cp .env.example .env
make build up
```

打开 **[http://127.0.0.1:4300](http://127.0.0.1:4300)**，从刚克隆的仓库中拖入[徒步社季报](examples/trail-club.zh-CN.html)，确认上传。示例只需一个 HTML 文件，数据均为虚构。

试着重现动图里的修改。选中 **42** 留下批注，把 HTML 中 9 月的数字和条形图数值从 18 改成 19，总数从 42 改成 43。在同一份作品里上传新版本，重新打开原链接，再从版本菜单切回第一版。

<p align="center"><img src="assets/demo.zh-CN.gif" alt="上传后作品默认私有。在分享设置中选择「任何人」，保持「展示到发现页」关闭，再复制链接。" width="820"></p>

示例配置只监听本机。能访问服务的人都可以上传，新作品默认私有。邀请他人前请先设置访问权限。运行 `make down` 可以停止服务并保留数据。 [浏览器要求](../CONTRIBUTING.md#browser-support) · Chrome 133+ / Safari 17.4+

云端版的匿名上传会在几天后过期。需要保留作品时，请先登录再上传。

## 可以发布什么

| 上传内容 | 打开后会看到什么 |
| --- | --- |
| 单个 HTML 文件 | 在沙箱内预览网页。可以直接改文字或编辑源码，保存为新版本。 |
| `dist/` 等文件夹，或 ZIP、RAR、7z、TAR、TAR.GZ、TGZ 压缩包 | 根目录有 `index.html` 或 `index.htm` 时自动打开首页。所有内容都套在同一个外层文件夹里时也能识别。找不到首页时显示文件目录，打开首页后也能点「查看文件」切回目录。 |
| PDF | 在线翻页或演示。文本搜索和提取需要文档带有文字层，扫描件不会自动做 OCR。 |
| Word 或 PowerPoint | 可下载原件。启用 Gotenberg 后可在线预览转换出的 PDF。 |

请先把 Web 项目构建成静态文件。服务端不执行项目构建，也不运行应用后端。预览在隔离的 iframe 中运行，无法使用平台登录会话。访问外部 API 需要配置允许列表。详见[运行限制](../src/content/publish-skill.md)。

文件夹和压缩包按完整版本替换。[压缩包默认上限](../SELFHOST.md#file-packages-and-the-archive-reader)为压缩后 100 MiB。下载原压缩包或导出源码 ZIP 需要源码导出权限。

## 评审与更新

以一份持续更新的季度报告为例，先确定收件人应该看到哪一版。

| 想让对方做什么 | 推荐做法 |
| --- | --- |
| 每次打开都看最新版 | 分享主链接 `/s/SLUG`。在「分享设置」中选择「任何人」，拿到链接的人即可访问（`unlisted`）。开启「展示到发现页」后，作品也会出现在公开列表里（`public`）。 |
| 只评审发出的那一版 | 创建固定到该版本的独立评论链接。每条独立链接都有自己的讨论区。主链接改回私有后，仍需单独撤销独立链接。 |
| 修改期间仍能找到已确认的版本 | 把已确认的版本标为[正式版](OFFICIAL-VERSIONS.md)。最新版、固定链接和访问权限都不会因此改变。 |
| 撤回一次更新 | 从历史记录中回滚。系统会把旧内容保存为新的当前版本。 |

有评论权限的评审人可以选中文字、指向图片或在 PDF 页面上框选区域。回复、@提及和站内通知方便大家跟进讨论。[评论](COMMENTS.md)保留原始版本和位置。

用文件夹整理作品，也可以通过全文搜索找回内容。搜索结果会按访问权限过滤。评论链接本身不授予源码访问权或编辑权。

## 接入 Agent

请给 Agent 一个它能访问的服务地址。云端 Agent 无法通过 `127.0.0.1` 连接你的电脑。

- **指南和技能**　打开部署实例的 `/for-agents` 查看接入步骤。Agent 可以直接读取 `/for-agents.md`，也可以安装 [Agent 技能](AGENT-SKILLS.md)。
- **MCP**　把 `https://reports.example.org/mcp` 换成自己的地址。远程客户端可使用 OAuth 或个人令牌。启用[内嵌预览](MCP.md#inline-previews)后，兼容的客户端可以直接显示作品。CLI 也提供[本地 stdio 转接](MCP.md#local-mcp-stdio)。
- **CLI**　下例需要 Node 24+ 和启用了 OIDC 登录的服务。请把示例域名换成你的服务地址。

接入后，把你发布的示例链接和这段话一起发给 Agent。

> 读一下这份报告里关于 9 月报名人数的批注。核对数字，改好条形图和总人数，再发布到原链接。如果期间有人上传了新版，先停下来告诉我改了什么。

下例用的是静态项目的构建目录 `dist/`。发布单页时，把目录换成 HTML 文件路径即可。

```bash
npm install -g @artifact-site/cli
artifact-site login --base https://reports.example.org
artifact-site publish dist/ --title "山野徒步社 · 第三季度"
```

CLI 和 MCP 默认私有发布。要允许拿到主链接的人查看作品，可运行 `artifact-site visibility SLUG unlisted`，或通过 `artifact_site_set_visibility` 将可见性设为 `unlisted`。

<p align="center"><img src="assets/agent.zh-CN.gif" alt="用 CLI 私有发布文件夹，再单独设置主链接的访问权限。" width="800"></p>

根据反馈修改时，把 `SLUG` 换成作品标识，把 `THREAD` 换成列表中的讨论 ID。第一条命令默认列出当前版本未解决的讨论。要查看固定链接和旧版本下的反馈，作品管理员可在列表命令中加上 `--aggregate --all-versions`。

```bash
artifact-site comments list SLUG --status open --json
artifact-site comments context SLUG THREAD --json
artifact-site export SLUG --out source.zip --json
```

先核对评审人当时看到的版本。把最新导出的源码包解压到 `revised/`，完成修改，再用导出结果中的 `versionId` 替换 `BASELINE`。

```bash
artifact-site update SLUG revised/ --expected-version BASELINE
```

如果期间有人发布了新版本，先拉取最新版、核对并合并双方的改动。更新后打开主链接确认结果。[CLI 命令](../cli/README.md) · [MCP 工具](MCP.md)

## 团队部署

1. 在 [`.env`](../.env.example) 中设置 `ARTIFACT_PUBLIC_URL` 和发布策略，并为服务配置 HTTPS。账号登录可选 `login` 配合 OIDC，自动化任务可选 `token`。运行 `make doctor` 检查配置。
2. 从[单机部署](../SELFHOST.md)开始，使用 PostgreSQL 和本地文件存储。需要预览 Office 文档时，设置 `ARTIFACT_WITH_GOTENBERG=on`。开放给团队前先配置配额并验证备份。
3. [多副本部署](../DEPLOY.md)使用外部 PostgreSQL 和共享的 S3 兼容存储。在 AWS 上可参考[通过 IAM 访问 S3 和 RDS](../SELFHOST.md#run-on-aws-with-iam-identities)。

[权限管理](RBAC.md) · [系统架构](../ARCHITECTURE.md) · [安全设计与问题报告](../SECURITY.md)

## 近期更新与后续计划

本文跟随 `main` 分支更新。请通过[变更日志](../CHANGELOG.md)核对你安装的服务端和 CLI 版本。主干近期加入了文件夹首页识别、可选的 MCP Apps 内嵌预览和 AWS IAM 支持，也改进了旧版浏览器内核的 PDF 兼容性、窄屏上传和切回标签页后的评论定位。

[路线图](../ROADMAP.md)列出了大文件上传和跨版本评审的改进方向，包括并排比较两个版本。这些仍是提案，尚未确定发布日期。

## 参与贡献

先阅读[开发与测试指南](../CONTRIBUTING.md)。欢迎[报告问题](https://github.com/lexmount/artifact-site/issues)，或在[讨论区](https://github.com/lexmount/artifact-site/discussions)分享使用场景。

## 协议

以下两种协议任选其一：

- Apache License 2.0（[LICENSE-APACHE](../LICENSE-APACHE)）
- MIT License（[LICENSE-MIT](../LICENSE-MIT)）

除非你另有声明，你有意提交给本项目的任何贡献都按上述双协议授权，不附加其他条款。

© 2025–2026 LexMount。第三方组件见 [NOTICE](../NOTICE)。
