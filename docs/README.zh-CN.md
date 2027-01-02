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

# 把报告发成链接，直接在原文上评审

用 **artifact-site** 在自己的服务器上分享交互式 HTML、静态网站和文档。读者打开链接就能操作页面，选中有疑问的地方直接评论。你或 AI Agent 按反馈改好后，读者点原链接就能看到新版。

[本地运行](#本地运行) · [查看示例 HTML](examples/trail-club.zh-CN.html) · [接入 Agent](#接入-agent) · [团队部署](#团队部署) · [路线图](#近期更新与后续计划)

<p align="center"><img src="assets/review.zh-CN.gif" alt="小陈选中 42，在侧栏提出修改意见。原链接打开第 2 版，显示 43。第 1 版的批注下方标出了关联的修订版。" width="880"></p>

<p align="center"><em><strong>42 人 → 43 人。</strong> 小陈发现 9 月少算了一人。作者用 CLI 发布第 2 版，再通过 MCP 将新版关联到<a href="assets/review-thread.zh-CN.png">第 1 版的原评论</a>。讨论仍然开放，方便小陈回来核对。</em></p>

## 发附件、部署静态网站，还是用 artifact-site？

想留一份离线副本，可以发附件。只需展示成品，可以部署静态网站。需要读者指出具体问题、改完再回来核对，就用 **artifact-site**。

| 场景 | **artifact-site** | PDF 或 ZIP 附件 | 基础静态托管 |
| --- | --- | --- | --- |
| **查看** | 操作网页、阅读 PDF | 打开 PDF 或解压 ZIP | 访问已部署的网站 |
| **批注** | 选文字、点图片、框选 PDF 区域 | 在副本上标注 | 另发网址，描述问题位置 |
| **留稿** | 固定评审版本，保留独立讨论区 | 保留原文件 | 平台支持时可保留部署快照链接 |
| **修订** | 沿用原链接，可关联原评论 | 再发一份文件 | 重新部署，另行通知 |
| **回滚** | 将旧内容恢复为新版 | 重发备份 | 恢复部署记录或重新构建 |
| **权限** | 分设访问范围和公开展示，可逐条撤销独立链接 | 已发出的副本由收件人保管 | 取决于托管平台的访问策略 |
| **Agent** | 用 CLI 或 MCP 读评论、导出源码、校验版本后更新 | 另行提供文件和反馈 | 自行连接部署与反馈工具 |

## 本地运行

准备好 Git、Make、Bash、Docker 24+ 和 Docker Compose 2.24+。Windows 用户可在已启用 Docker Desktop 集成的 WSL2 中执行。下面的命令从全新仓库构建镜像，自动准备 Node 环境并启动本地 PostgreSQL。

```bash
git clone https://github.com/lexmount/artifact-site.git
cd artifact-site
cp .env.example .env
make build up
```

打开 **[http://127.0.0.1:4300](http://127.0.0.1:4300)**，从刚克隆的仓库中拖入[徒步社季报](examples/trail-club.zh-CN.html)，确认上传。示例只需一个 HTML 文件，数据均为虚构。

**不登录，先试一次更新。** 在 HTML 里把 9 月人数和条形图数值从 18 改为 19，合计从 42 改为 43。用同一个浏览器向这份作品上传新版本。刷新原链接，确认总数是 43，再从版本菜单切回 v1 看 42。写批注需要登录，匿名上传者也一样。

示例配置只监听本机。能访问服务的人都可以上传，新作品默认私有。邀请他人前请先设置访问权限。运行 `make down` 可以停止服务并保留数据。 [浏览器要求](../CONTRIBUTING.md#browser-support) · Chrome 133+ / Safari 17.4+

## 可以发布什么

| 上传内容 | 打开后会看到什么 |
| --- | --- |
| 单个 HTML 文件 | 在沙箱内预览网页。可以直接改文字或编辑源码，保存为新版本。 |
| `dist/` 等文件夹，或 ZIP、RAR、7z、TAR、TAR.GZ、TGZ 压缩包 | 根目录有 `index.html` 或 `index.htm` 时自动打开首页。所有内容都套在同一个外层文件夹里时也能识别。找不到首页时显示文件目录，打开首页后也能点「查看文件」切回目录。 |
| PDF | 在线翻页或演示。文本搜索和提取需要文档带有文字层，扫描件不会自动做 OCR。 |
| Word 或 PowerPoint | 可下载原件。启用 Gotenberg 后可在线预览转换出的 PDF。 |

<p align="center"><img src="assets/pdf-review.zh-CN.png" alt="评审人在 PDF 里框选 5 月的柱子，询问当月是否开通了新快线。" width="880"></p>

请先把 Web 项目构建成静态文件。服务端不执行项目构建，也不运行应用后端。预览在隔离的 iframe 中运行，无法使用平台登录会话。访问外部 API 需要配置允许列表。详见[运行限制](../src/content/publish-skill.md)。

文件夹和压缩包按完整版本替换。[压缩包默认上限](../SELFHOST.md#file-packages-and-the-archive-reader)为压缩后 100 MiB。下载原压缩包或导出源码 ZIP 需要源码导出权限。

## 评审与更新

**发给读者，但不列入公开目录。** 打开「分享设置」，复制链接前先确认谁能访问。演示中，读者起初打不开私有报告。作者允许任何人凭链接访问后，读者就能打开，报告仍不会出现在「发现作品」里。

<p align="center"><img src="assets/demo.zh-CN.gif" alt="收件人最初无法打开私有报告。作者把分享范围改为任何人，保持展示到发现页关闭，收件人再打开链接就能看到报告。" width="880"></p>

**请同事一起试试。** 在已配置登录的实例上，登录后上传原始报告，允许另一位已登录的读者评论。请对方选中 **42**，点击「添加评论」，在侧栏写下意见。先读完这条批注，再上传第 2 版。

以一份持续更新的季度报告为例，先确定收件人应该看到哪一版。

| 想让对方做什么 | 推荐做法 |
| --- | --- |
| 每次打开都看最新版 | 分享主链接 `/s/SLUG`。在「分享设置」中选择「任何人」，拿到链接的人即可访问（`unlisted`）。开启「展示到发现页」后，作品也会出现在公开列表里（`public`）。 |
| 只评审发出的那一版 | 创建固定到该版本的独立评论链接。每条独立链接都有自己的讨论区。主链接改回私有后，仍需单独撤销独立链接。 |
| 修改期间仍能找到已确认的版本 | 把已确认的版本标为[正式版](OFFICIAL-VERSIONS.md)。最新版、固定链接和访问权限都不会因此改变。 |
| 撤回一次更新 | 从历史记录中回滚。系统会把旧内容保存为新的当前版本。 |

有评论权限的评审人可以选中文字、指向图片或在 PDF 页面上框选区域。回复、@提及和站内通知方便大家跟进讨论。[评论](COMMENTS.md)保留原始版本和位置。

**作品库有 5 件作品，发现页只有 3 件。** 在「我的作品」打开「筛选与排序」，筛出唯一一份私有 PDF。清除筛选，切换到网格视图，再打开「发现作品」。这里仅列出选择公开展示的 3 个页面，私有 PDF 和仅凭链接访问的报告都不会出现。

两处都能按标题查找。作品库还支持文件夹归档和批量调整分享设置。

<p align="center"><img src="assets/library.zh-CN.gif" alt="从列表筛出私有 PDF，再切到网格视图。发现页只展示 3 个公开页面。" width="880"></p>

要搜正文，可通过 API、CLI 或 MCP 检索有权访问且已建立索引的内容。单凭评论链接无法获取源码或编辑作品。

## 接入 Agent

可以把同一份报告交给自己常用的 Agent。请提供它能访问的实例地址。远程客户端无法通过 `127.0.0.1` 访问你的电脑。

- **指南和技能**　打开部署实例的 `/for-agents` 查看接入步骤。Agent 可以直接读取 `/for-agents.md`，也可以安装 [Agent 技能](AGENT-SKILLS.md)。
- **MCP**　把 `https://reports.example.org/mcp` 换成自己的地址。远程客户端可使用 OAuth 或个人令牌。启用[内嵌预览](MCP.md#inline-previews)后，兼容的客户端可以直接显示作品。CLI 也提供[本地 stdio 转接](MCP.md#local-mcp-stdio)。
- **CLI**　下例需要 Node 24+ 和启用了 OIDC 登录的服务。请把示例域名换成你的服务地址。

要复现上面的团队评审，请把主链接和下面这段话发给接入 MCP 的 Agent。先确认它有权读取该讨论和源码，也有权编辑作品。

> 读一下 9 月报名人数的批注，核对批注所在版本和最新版。如果期间有人发了新版，先停下来告诉我差异。否则请改好图表和总人数，发布到原链接，把新版关联到这条讨论，留给评审人确认。

你自己的 Agent 可以读取反馈，用 `artifact_site_comment_result` 关联修订版。这个操作只记录处理结果，不会代发回复或结束讨论。需要回复时，在网页里操作。

**想用 CLI 操作？** 在仓库根目录执行以下命令。已经发布过示例就跳过发布命令。新建作品后，先分享给评审人，收到批注再查询。

```bash
npm install -g @artifact-site/cli
artifact-site login --base https://reports.example.org
artifact-site publish docs/examples/trail-club.zh-CN.html
```

CLI 和 MCP 默认私有发布。要允许拿到主链接的人查看作品，可运行 `artifact-site visibility SLUG unlisted`，或通过 `artifact_site_set_visibility` 将可见性设为 `unlisted`。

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

<p align="center"><img src="assets/agent.zh-CN.gif" alt="CLI 示例使用占位标识，输出已节选。读取评论、导出源码、校验版本并更新，再通过 MCP 关联修订版。" width="820"></p>

如果期间有人发布了新版本，先拉取最新版、核对并合并双方的改动。更新后打开主链接确认结果。[CLI 命令](../cli/README.md) · [MCP 工具](MCP.md)

## 团队部署

1. 在 [`.env`](../.env.example) 中设置 `ARTIFACT_PUBLIC_URL` 和发布策略，并为服务配置 HTTPS。账号登录可选 `login` 配合 OIDC，自动化任务可选 `token`。运行 `make doctor` 检查配置。
2. 从[单机部署](../SELFHOST.md)开始，使用 PostgreSQL 和本地文件存储。需要预览 Office 文档时，设置 `ARTIFACT_WITH_GOTENBERG=on`。开放给团队前先配置配额并验证备份。
3. [多副本部署](../DEPLOY.md)使用外部 PostgreSQL 和共享的 S3 兼容存储。在 AWS 上可参考[通过 IAM 访问 S3 和 RDS](../SELFHOST.md#run-on-aws-with-iam-identities)。

[权限管理](RBAC.md) · [系统架构](../ARCHITECTURE.md) · [安全设计与问题报告](../SECURITY.md)

<p align="center">
  <a href="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml"><img src="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="#协议"><img src="https://img.shields.io/badge/license-Apache--2.0%20OR%20MIT-blue.svg" alt="协议：Apache-2.0 OR MIT"></a>
  <a href="../.nvmrc"><img src="https://img.shields.io/badge/node-%E2%89%A5%2024-brightgreen.svg" alt="Node 24"></a>
  <a href="../ROADMAP.md"><img src="https://img.shields.io/badge/roadmap-what's%20next-8a5a2b.svg" alt="路线图"></a>
  <a href="https://www.npmjs.com/package/@artifact-site/cli"><img src="https://img.shields.io/npm/v/@artifact-site/cli" alt="npm"></a>
  <a href="https://github.com/lexmount/artifact-site/releases/latest"><img src="https://img.shields.io/github/v/release/lexmount/artifact-site" alt="GitHub Release"></a>
</p>

## 近期更新与后续计划

本文跟随 `main` 更新。在[首页](assets/home.zh-CN.png)选择「上传作品」或「复制提示词给 Agent」。打开作品后，可以按编号查找历史版本，也可以直接在讨论卡片里回复。已安装的版本请对照[变更日志](../CHANGELOG.md)。

[路线图](../ROADMAP.md)中的版本并排比较、在网页里搜索报告正文等仍是提案，本页演示只用到了当前可用的功能。

## 参与贡献

先阅读[开发与测试指南](../CONTRIBUTING.md)。欢迎[报告问题](https://github.com/lexmount/artifact-site/issues)，或在[讨论区](https://github.com/lexmount/artifact-site/discussions)分享使用场景。

## 协议

以下两种协议任选其一：

- Apache License 2.0（[LICENSE-APACHE](../LICENSE-APACHE)）
- MIT License（[LICENSE-MIT](../LICENSE-MIT)）

除非你另有声明，你有意提交给本项目的任何贡献都按上述双协议授权，不附加其他条款。

© 2025–2026 LexMount。第三方组件见 [NOTICE](../NOTICE)。
