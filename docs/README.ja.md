<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/artifact-site-banner-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/artifact-site-banner.png">
    <img src="assets/artifact-site-banner.png" alt="artifact-site — 公開、レビュー、改訂" width="1000">
  </picture>
</p>

<p align="center">
  <a href="../README.md">English</a> |
  <a href="README.zh-CN.md">简体中文</a> |
  <strong>日本語</strong> |
  <a href="README.de.md">Deutsch</a> |
  <a href="README.fr.md">Français</a> |
  <a href="README.es.md">Español</a>
</p>

# 好きな AI エージェントで、仲間と一緒につくろう

Codex、Claude Code、Google Antigravity など、一人ひとりが好きなエージェントを使えます。仲間と作った Web ページやレポート、文書は、自分のサーバー上の**共通の作業スペース**にまとめられます。

仲間がグラフの数値にコメントを残したら、別のエージェントに修正を頼めます。**リンクは変わらず、コメントも変更履歴も残ります。**

ファイルを直接アップロードするか、権限を付与したエージェントから CLI または MCP 経由で公開できます。

**[オンラインで試す](https://yours.page)** · [ローカルで起動](#ローカルで起動する) · [レビュー](#レビューと改訂) · [エージェントを接続](#エージェントを接続する) · [対応形式](#公開できるもの) · [チームで運用](#チームで運用する) · [ロードマップ](#最近の変更と今後の予定)

## なぜ artifact-site を選ぶのか

| 選ぶポイント | artifact-site | [Claude Artifacts](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them) | [ChatGPT Sites](https://learn.chatgpt.com/docs/sites) | PDF / ZIP | 静的ホスティング |
| --- | --- | --- | --- | --- | --- |
| 使えるエージェントは？ | **どのエージェントでも**。ファイル、CLI、MCP 経由 | Claude、Claude Code | ChatGPT、Codex | ファイルを出力できるツール | 静的サイト生成ツール |
| 誰が引き継げる？ | **権限を与えた別のエージェント**が同じ URL で修正 | 新しい [Claude Code セッション](https://code.claude.com/docs/en/artifacts) | [招待された編集者](https://learn.chatgpt.com/docs/sites/publishing-and-sharing) | コピーを持つ人 | デプロイ権限がある人 |
| レビュー方法は？ | **テキスト、画像、PDF の範囲に注釈** | [作品にコメント](https://support.claude.com/en/articles/9547008-share-artifacts) | 非公開でプレビュー | コピーに注釈 | URL と指摘を別途送付 |
| どの版が開く？ | **最新版か特定の版**をリンクごとに選択 | Claude Code で最後に公開した版 | [デプロイした版](https://learn.chatgpt.com/docs/sites/managing-a-site) | 受け取った版 | 現在の公開版 |
| ホストは？ | **自分のサーバー**とローカルまたは S3 互換ストレージ | Anthropic | OpenAI | 各受信者 | 選んだホスト |

<p align="center"><img src="assets/review.gif" alt="Mia が 42 を選んでサイドバーにコメントします。同じリンクで開く v2 の合計は 43 です。v1 のスレッドに v2 が関連付けられています。" width="880"></p>

<p align="center"><em>申込者を 42 人から 43 人に修正。元のリンクで最新版が開き、<a href="assets/review-thread.png">初稿のコメント</a>も残ります。</em></p>

Docker を使わずに試すには、架空のデータを使った[サンプルレポート](examples/trail-club.html)をダウンロードし、[yours.page](https://yours.page) にアップロードしてください。

## ローカルで起動する

Git、Make、Bash、Docker 24 以上、Docker Compose 2.24 以上が必要です。Windows では Docker Desktop と連携した WSL2 を使います。アプリと PostgreSQL はコンテナで動作します。

```bash
git clone https://github.com/lexmount/artifact-site.git
cd artifact-site
cp .env.example .env
make build up
```

1. **ログインせずに公開します。** [**http://127.0.0.1:4300**](http://127.0.0.1:4300) を開き、クローンしたリポジトリの [`docs/examples/trail-club.html`](examples/trail-club.html) をアップロードします。レポートのリンクを控えておきます。
2. **申込者数を修正します。** HTML ファイルをコピーし、9 月の棒グラフの高さ `--n: 18` とラベル `<span>18</span>` の 18 をそれぞれ 19 に変更します。`id="count"` の直後の合計も 42 から 43 に直します。
3. **両方の版を確認します。** 同じブラウザーでレポートを開き、**⋯ → Upload new version** から修正したファイルをアップロードします。元のリンクを開き直すと **43**、バージョンメニューで **v1** を選ぶと **42** が表示されます。

初期設定ではこの端末からのみ接続できます。サービスに接続できる人は誰でもアップロードでき、新しい作品は既定で非公開です。`make down` でデータを残して停止します。[対応ブラウザー](../CONTRIBUTING.md#browser-support) · Chrome 133 以上 / Safari 17.4 以上

## レビューと改訂

**コメントには[ログインの設定](../SELFHOST.md#sign-in)が必要です。** ログインして元のレポートをアップロードし、同僚にコメント権限を付与します。同僚にもログインしてもらい、**42** を選んで **Add comment** から「9 月は 19 人です。合計を 43 人に直せますか？」と入力してもらいます。次の手順でエージェントに修正を依頼するので、v1 のままにしておきます。

[コメント](COMMENTS.md)は元の版のテキスト、画像、PDF の指定範囲に残ります。コメント用リンクだけでは作品の編集やソースのエクスポートはできません。

**公開一覧に載せずに共有します。** リンクを知っている人なら誰でも閲覧できるようにするには、**Sharing → Anyone** を選び、**List in Discover** はオフにします。転送先でもリンクは有効です。機密情報を含むレポートは非公開にしてください。

<p align="center"><img src="assets/demo.gif" alt="非公開の作品は読者には開けません。リンクを知る人に閲覧を許可し、公開一覧への掲載をオフにしたまま共有します。" width="880"></p>

| 読者の目的 | 操作 |
| --- | --- |
| 常に最新版を開く | 閲覧権限のある人にメインリンク `/s/SLUG` を送ります。 |
| 受け取った時点の原稿をレビューする | その版に固定したコメント用の独立リンクを作ります。議論はリンクごとに分かれます。メインリンクを非公開に戻しても、独立リンクは個別に取り消す必要があります。 |
| 作業中でも承認済みの版を参照する | 対象を[正式版](OFFICIAL-VERSIONS.md)に指定します。最新版、固定リンク、アクセス権は変わりません。 |
| 更新を取り消す | 履歴からロールバックします。過去の内容が新しい最新版になります。 |

## エージェントを接続する

ファイルをアップロードするだけならエージェントの設定は不要です。公開や更新を任せるには MCP または CLI を使います。エージェントから接続できるアドレスを指定してください。リモートのエージェントからは `127.0.0.1` で手元の端末に接続できません。

[ホーム](assets/home.png)で **Copy prompt for agent** を選びます。設定手順は `/for-agents` にあります。エージェントは `/for-agents.md` を読むか、[エージェント用スキル](AGENT-SKILLS.md)を使えます。

### MCP でレポートを修正する

`https://reports.example.org/mcp` のドメインを自分のものに置き換え、OAuth または個人トークンで接続します。[埋め込みプレビュー](MCP.md#inline-previews) · [ローカル stdio 中継](MCP.md#local-mcp-stdio)

エージェントに議論とソースを読む権限と、作品を編集する権限を付与し、メインリンクと次の依頼を送ります。

> 9 月のコメントを読んでください。レビュー後に更新があれば作業を止め、変更点を見せてください。なければグラフと合計を直し、同じ URL に公開して修正版をコメントに関連付けてください。レビュー担当者が確認できるよう、スレッドは開いたままにしてください。

MCP ツール `artifact_site_comment_result` は v2 を v1 のスレッドに関連付けます。返信やスレッドの終了は行いません。

### CLI から公開する

Node 24 以上と OIDC ログインを設定したサーバーが必要です。サーバーのアドレスを置き換え、リポジトリのルートで実行します。レポートをアップロード済みなら `publish` は省略します。

```bash
npm install -g @artifact-site/cli
artifact-site login --base https://reports.example.org
artifact-site publish docs/examples/trail-club.html
```

CLI と MCP で公開した作品は既定で非公開です。リンクを送る前に **Sharing** を確認します。

<details>
<summary>CLI で新しい版を上書きせずにコメントを反映する</summary>

コメントが届いたら 1 行ずつ実行します。`SLUG` は `/s/SLUG` の識別子、`THREAD` は最初のコマンドで取得した現行版の未解決スレッドの `threadId` に置き換えます。管理者は `--` の前に `--aggregate --all-versions` を付けると、固定リンクや以前の版の議論も取得できます。

```bash
artifact-site --json comments list --status open -- SLUG
artifact-site --json comments context -- SLUG THREAD
artifact-site --json export --out source.zip -- SLUG
unzip source.zip -d revised
```

スレッドの `scope.versionId`とエクスポート結果の `versionId` を比較します。一致したら `revised/index.html` を編集し、`BASELINE` をその ID に置き換えます。

```bash
artifact-site update --expected-version BASELINE -- SLUG revised/index.html
```

その間に別の人が公開していたら、再度エクスポートして双方の変更を統合します。元のリンクで結果を確認します。

</details>

<p align="center"><img src="assets/agent.gif" alt="CLI でコメントを読み、ソースを取得して版を確認しながら更新し、MCP で修正版を関連付けます。ID は例示用で出力は抜粋です。" width="820"></p>

[CLI リファレンス](../cli/README.md) · [MCP ツール](MCP.md)

## 公開できるもの

Web プロジェクトは事前に静的ファイルにビルドします。サーバーはビルドやアプリのバックエンドを実行しません。プレビューはログインセッションにアクセスできない隔離された iframe 内で動作します。外部 API には許可リストが必要です。[実行時の制限](../src/content/publish-skill.md)

| アップロードするもの | 開いたときの動作 |
| --- | --- |
| 単一の HTML ファイル | サンドボックスで表示します。画面上のテキストやソースを編集して新しい版を保存できます。 |
| `dist/` などのフォルダー、または ZIP、RAR、7z、TAR、TAR.GZ、TGZ アーカイブ | ルートに `index.html` または `index.htm` があればホームページを開き、なければファイル一覧を表示します。**View files** からも一覧を開けます。 |
| PDF | ページ送りとプレゼンテーションに対応しています。検索とテキスト抽出にはテキスト層が必要です。スキャン画像の自動 OCR は行いません。 |
| Word または PowerPoint | 原本をダウンロードできます。Gotenberg を有効にすると PDF に変換してプレビューできます。 |

フォルダーとアーカイブは一式を差し替えます。[アーカイブの上限](../SELFHOST.md#file-packages-and-the-archive-reader)は既定で圧縮後 100 MiB です。元のアーカイブのダウンロードやソース ZIP の出力にはソースのエクスポート権限が必要です。

<p align="center"><img src="assets/pdf-review.png" alt="PDF のグラフで 5 月の棒を囲み、新しい急行がその月に運行を開始したか尋ねています。" width="880"></p>

**ライブラリと Explore。** 例の 5 件のうち、公開一覧に載るのは 3 件です。非公開の PDF とリンク限定のレポートはライブラリに残ります。

<p align="center"><img src="assets/library.gif" alt="非公開の PDF を絞り込み、リストからグリッドに切り替え、Explore で公開中の 3 件を確認します。" width="880"></p>

どちらもタイトルで検索できます。ライブラリではフォルダーで整理し、共有設定を一括変更できます。閲覧権限があり索引が作成された本文は API、CLI、MCP から検索できます。

## チームで運用する

1. HTTPS を設定し、[`.env`](../.env.example) に `ARTIFACT_PUBLIC_URL` を指定します。外部に公開する前に、ユーザー向けには `ARTIFACT_CREATE_POLICY=login` と OIDC を、自動化用には `token` を設定します。`make doctor` で構成を確認します。
2. [単一ホスト](../SELFHOST.md)、PostgreSQL、ローカルファイルから始められます。Office のプレビューには `ARTIFACT_WITH_GOTENBERG=on` を設定します。利用開始前にクォータを設定し、バックアップを検証します。
3. [複数レプリカ](../DEPLOY.md)では外部の PostgreSQL と S3 互換の共有ストレージを使います。AWS 上では [IAM による S3 と RDS への接続](../SELFHOST.md#run-on-aws-with-iam-identities)を参照してください。

[アクセス制御](RBAC.md) · [アーキテクチャ](../ARCHITECTURE.md) · [セキュリティと報告窓口](../SECURITY.md)

## 最近の変更と今後の予定

このガイドは `main` に対応しています。バージョン番号での検索や議論のカードからの返信が可能です。お使いの版は[変更履歴](../CHANGELOG.md)で確認してください。

版を横に並べて比較する機能やブラウザーからのレポート横断本文検索は[ロードマップ](../ROADMAP.md)の提案段階です。

<p align="center">
  <a href="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml"><img src="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="#ライセンス"><img src="https://img.shields.io/badge/license-Apache--2.0%20OR%20MIT-blue.svg" alt="ライセンス: Apache-2.0 OR MIT"></a>
  <a href="../.nvmrc"><img src="https://img.shields.io/badge/node-%E2%89%A5%2024-brightgreen.svg" alt="Node 24"></a>
  <a href="../ROADMAP.md"><img src="https://img.shields.io/badge/roadmap-what's%20next-8a5a2b.svg" alt="ロードマップ"></a>
  <a href="https://www.npmjs.com/package/@artifact-site/cli"><img src="https://img.shields.io/npm/v/@artifact-site/cli" alt="npm"></a>
  <a href="https://github.com/lexmount/artifact-site/releases/latest"><img src="https://img.shields.io/github/v/release/lexmount/artifact-site" alt="GitHub Release"></a>
</p>

## コントリビューション

[開発とテストの手引き](../CONTRIBUTING.md)をご覧ください。[不具合の報告](https://github.com/lexmount/artifact-site/issues)や[使い方の相談](https://github.com/lexmount/artifact-site/discussions)も歓迎します。

## ライセンス

次のいずれかのライセンスを選択できます。

- Apache License, Version 2.0（[LICENSE-APACHE](../LICENSE-APACHE)）
- MIT license（[LICENSE-MIT](../LICENSE-MIT)）

明示的に別段の表明をしない限り、あなたが本プロジェクトへの取り込みを意図して提出した貢献は、追加の条項や条件なしに上記のデュアルライセンスで提供されるものとします。

© 2025–2026 LexMount. サードパーティのコンポーネントは [NOTICE](../NOTICE) に記載しています。
