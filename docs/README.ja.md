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

# エージェントが作ったページを、その場でチームレビュー

**artifact-site** は、さまざまなツールや AI エージェントで作ったレポート、静的サイト、文書を自分のサーバーにまとめられる作品庫です。リンクを共有すれば、同僚がページ上の数字を選んで指摘できます。自分で直してもエージェントに頼んでも、初稿と議論が残ります。

[クラウド版を試す](https://yours.lexmount.com/artifact-site) · [ローカルで起動](#ローカルで起動する) · [エージェントを接続](#エージェントを接続する) · [チームで運用](#チームで運用する) · [ロードマップ](#最近の変更と今後の予定)

<p align="center"><img src="assets/review.gif" alt="Mia が 42 を選択。作成者の依頼でエージェントが 43 に修正し、v1 のスレッドに修正版 v2 を関連付けます。" width="880"></p>

<p align="center"><em>ログインした 2 人の例です。Mia が集計漏れを見つけ、<strong>42</strong> にコメントします。作成者の依頼でエージェントが CLI から <strong>43</strong> に修正した版を公開し、MCP で元の議論に v2 を関連付けます。</em></p>

## 数字を直したら、どう確認する？

| 共有方法 | 修正の確認方法 |
| --- | --- |
| **artifact-site** | 動くページ上で議論します。メインリンクで最新版を開き、版を固定した別リンクで元の内容と独立した議論を確認できます。 |
| PDF または ZIP の添付 | オフラインでの受け渡しに便利です。PDF の注釈やメッセージで場所を伝え、修正版を送り直して最終ファイルを確認します。 |
| 静的ホスティング | 既存のビルド環境を活用できます。同じ URL に再デプロイし、レビューの履歴は連携ツールで管理します。 |

## ローカルで起動する

Git、Make、Bash、Docker 24 以上、Docker Compose 2.24 以上を用意します。Windows では Docker Desktop と連携した WSL2 で実行してください。次の手順では新しくクローンしたリポジトリから、Node を含むイメージをビルドし、ローカルの PostgreSQL を起動します。

```bash
git clone https://github.com/lexmount/artifact-site.git
cd artifact-site
cp .env.example .env
make build up
```

**[http://127.0.0.1:4300](http://127.0.0.1:4300)** を開き、クローンしたリポジトリから[ハイキングクラブのレポート](examples/trail-club.html)をドラッグしてアップロードします。架空のデータを使った単一の HTML ファイルです。

**ログインせずに更新を試す。** HTML の 9 月の数値と棒の値を 18 から 19 に、合計を 42 から 43 に変更します。同じブラウザから同じ作品の新版をアップロードし、元のリンクで 43 を確認します。版メニューで v1 に戻ると 42 が残っています。コメントの投稿には作成者もログインが必要です。

設定例ではこのコンピューターからのみ接続できます。サービスに接続できる人は誰でもアップロードでき、新規サイトの初期設定は非公開です。ほかの人を招く前にアクセス権を設定してください。`make down` でデータを残したままサービスを停止できます。 [対応ブラウザー](../CONTRIBUTING.md#browser-support) · Chrome 133+ / Safari 17.4+

クラウド版に匿名でアップロードしたファイルは数日で期限切れになります。残したい場合はログインしてからアップロードしてください。

## 公開できるもの

| アップロードするもの | 開いたときの動作 |
| --- | --- |
| 単一の HTML ファイル | サンドボックスで表示します。画面上のテキストやソースを編集して新しい版を保存できます。 |
| `dist/` などのフォルダー、または ZIP、RAR、7z、TAR、TAR.GZ、TGZ | ルートの `index.html` または `index.htm` を自動で開きます。全体が一つのフォルダーに収まっている場合も対象です。トップページがないときはファイル一覧が開きます。トップページからは **View files** で一覧に戻れます。 |
| PDF | ページ送りとプレゼンテーションに対応しています。検索とテキスト抽出にはテキスト層が必要です。スキャン画像の自動 OCR は行いません。 |
| Word または PowerPoint | 原本をダウンロードできます。Gotenberg を有効にすると PDF に変換してプレビューできます。 |

<p align="center"><img src="assets/pdf-review.png" alt="PDF のグラフで 5 月の棒を囲み、新しい急行の運行開始について質問しています。" width="880"></p>

Web プロジェクトは事前に静的ファイルにビルドしてください。サーバーはプロジェクトのビルドやアプリのバックエンドを実行しません。プレビューはサービスのログインセッションから隔離した iframe で動作します。外部 API への接続には許可リストの設定が必要です。[実行環境の制約](../src/content/publish-skill.md)をご覧ください。

フォルダーとアーカイブは一式を差し替えます。[アーカイブの上限](../SELFHOST.md#file-packages-and-the-archive-reader)は既定で圧縮後 100 MiB です。元のアーカイブのダウンロードやソース ZIP の出力にはソースのエクスポート権限が必要です。

## レビューと改訂

**初稿からチームレビューを試す。** ログインを設定済みのサーバーにサインインし、未修正のサンプルを新規公開します。コメント権限のある別のユーザーにログインしてもらい、メインリンクから **42** を選んでコメントを依頼します。自分かエージェントが読むまで v1 のままにします。

<p align="center"><img src="assets/demo.gif" alt="非公開の作品は読者には開けません。リンクを知る人に閲覧を許可し、公開一覧への掲載をオフにしたまま共有します。" width="880"></p>

たとえば四半期レポートの数値を更新しているときは、読者に見せたい版に応じてリンクを選びます。

| 読者の目的 | 操作 |
| --- | --- |
| 常に最新版を開く | メインリンク `/s/SLUG` を共有します。**Sharing** で **Anyone** を選ぶとリンクを知る人が閲覧でき（`unlisted`）、**List in Discover** を有効にすると公開一覧にも載ります（`public`）。 |
| 受け取った時点の原稿をレビューする | その版に固定したコメント用の独立リンクを作ります。議論はリンクごとに分かれます。メインリンクを非公開に戻しても、独立リンクは個別に取り消す必要があります。 |
| 作業中でも承認済みの版を参照する | 対象を[正式版](OFFICIAL-VERSIONS.md)に指定します。最新版、固定リンク、アクセス権は変わりません。 |
| 更新を取り消す | 履歴からロールバックします。過去の内容が新しい最新版になります。 |

コメント権限があれば、テキストを選択したり、画像の一部を指したり、PDF のページ上で範囲を指定したりできます。返信、メンション、アプリ内通知で議論を追えます。[コメント](COMMENTS.md)には元の版と位置が記録されます。

フォルダーで整理し、一覧ではタイトルを検索できます。API、CLI、MCP からは閲覧権限のある索引済みの本文を検索できます。コメント用リンクだけではソースの閲覧や編集はできません。

## エージェントを接続する

エージェントから到達できるサーバーのアドレスを使ってください。リモートのエージェントは `127.0.0.1` で手元の PC に接続できません。

- **ガイドとスキル**　サーバーの `/for-agents` に接続手順があります。エージェントは `/for-agents.md` を直接読むか、[スキル](AGENT-SKILLS.md)をインストールできます。
- **MCP**　`https://reports.example.org/mcp` のホスト名を自分のものに置き換えます。リモート接続には OAuth または個人トークンを使えます。対応クライアントでは[埋め込みプレビュー](MCP.md#inline-previews)を有効にできます。CLI には[ローカルの stdio 中継機能](MCP.md#local-mcp-stdio)もあります。
- **CLI**　次の例には Node 24 以上と OIDC ログインを有効にしたサーバーが必要です。アドレスを置き換えてください。

上のレビュー例では、議論とソースの読み取り権限、作品の編集権限を持つ MCP エージェントにメインリンクと次の依頼を渡します。

> 9 月の申込者数に関するコメントの対象版と最新版を確認してください。更新があれば作業を止めて差分を教えてください。なければグラフと合計を直し、同じ URL に公開して新版をスレッドに関連付けてください。確認用に議論は開いたままにしてください。

MCP の `artifact_site_comment_result` で対応した版を記録できます。返信と議論の終了は別々の操作です。

**CLI を使う場合**はリポジトリのルートで実行します。公開済みなら公開コマンドは省略します。新規の場合は共有してコメントを受け取ってから一覧を取得します。

```bash
npm install -g @artifact-site/cli
artifact-site login --base https://reports.example.org
artifact-site publish docs/examples/trail-club.html
```

CLI と MCP の既定の公開範囲は非公開です。メインリンクを知る人に閲覧を許可するには、`artifact-site visibility SLUG unlisted` を実行するか、`artifact_site_set_visibility` で `unlisted` を指定します。

フィードバックを反映するには、`SLUG` をサイトの識別子、`THREAD` を一覧にあるスレッド ID に置き換えます。最初のコマンドは既定で現在の版の未解決スレッドを表示します。サイト管理者は一覧コマンドに `--aggregate --all-versions` を追加すれば、固定リンクや過去の版に寄せられたコメントも確認できます。

```bash
artifact-site comments list SLUG --status open --json
artifact-site comments context SLUG THREAD --json
artifact-site export SLUG --out source.zip --json
```

まずレビュー時の版を確認します。最新版の ZIP を `revised/` に展開して編集し、`BASELINE` にエクスポート結果の `versionId` を指定します。

```bash
artifact-site update SLUG revised/ --expected-version BASELINE
```

<p align="center"><img src="assets/agent.gif" alt="CLI でコメントを読み、ソースをエクスポートし、版を確認してから更新する例です。ID は例示用で出力は抜粋です。" width="820"></p>

作業中に別の人が更新した場合は、最新版を取得して変更内容をすり合わせます。更新後はメインリンクで結果を確認してください。[CLI リファレンス](../cli/README.md) · [MCP ツール](MCP.md)

## チームで運用する

1. [`.env`](../.env.example) で `ARTIFACT_PUBLIC_URL` と公開ポリシーを指定し、HTTPS を設定します。アカウントには OIDC の `login`、自動化には `token` を選べます。`make doctor` で設定を確認してください。
2. [単一ホスト](../SELFHOST.md)、PostgreSQL、ローカルファイルから始められます。Office のプレビューには `ARTIFACT_WITH_GOTENBERG=on` を設定します。利用開始前にクォータを設定し、バックアップを検証します。
3. [複数レプリカ](../DEPLOY.md)では外部の PostgreSQL と S3 互換の共有ストレージを使います。AWS 上では [IAM による S3 と RDS への接続](../SELFHOST.md#run-on-aws-with-iam-identities)を参照してください。

[アクセス制御](RBAC.md) · [アーキテクチャ](../ARCHITECTURE.md) · [セキュリティと報告窓口](../SECURITY.md)

<p align="center">
  <a href="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml"><img src="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="#ライセンス"><img src="https://img.shields.io/badge/license-Apache--2.0%20OR%20MIT-blue.svg" alt="ライセンス: Apache-2.0 OR MIT"></a>
  <a href="../.nvmrc"><img src="https://img.shields.io/badge/node-%E2%89%A5%2024-brightgreen.svg" alt="Node 24"></a>
  <a href="../ROADMAP.md"><img src="https://img.shields.io/badge/roadmap-what's%20next-8a5a2b.svg" alt="ロードマップ"></a>
  <a href="https://www.npmjs.com/package/@artifact-site/cli"><img src="https://img.shields.io/npm/v/@artifact-site/cli" alt="npm"></a>
  <a href="https://github.com/lexmount/artifact-site/releases/latest"><img src="https://img.shields.io/github/v/release/lexmount/artifact-site" alt="GitHub Release"></a>
</p>

## 最近の変更と今後の予定

このガイドは `main` に合わせて更新しています。導入済みのサーバーと CLI のバージョンを[変更履歴](../CHANGELOG.md)と照らし合わせてください。最近の変更にはフォルダーのトップページの自動表示、任意の MCP Apps プレビュー、AWS IAM への対応があります。旧版 WebView での PDF 表示、狭い画面でのアップロード、タブ復帰時のコメントの位置合わせも改善しました。

[ロードマップ](../ROADMAP.md)には、大容量アップロードの改善や、二つの版を並べて比較する機能など、複数の版にまたがるレビューの提案を掲載しています。リリース日は未定です。

## コントリビューション

[開発とテストの手引き](../CONTRIBUTING.md)をご覧ください。[不具合の報告](https://github.com/lexmount/artifact-site/issues)や[使い方の相談](https://github.com/lexmount/artifact-site/discussions)も歓迎します。

## ライセンス

次のいずれかのライセンスを選択できます。

- Apache License, Version 2.0（[LICENSE-APACHE](../LICENSE-APACHE)）
- MIT license（[LICENSE-MIT](../LICENSE-MIT)）

明示的に別段の表明をしない限り、あなたが本プロジェクトへの取り込みを意図して提出した貢献は、追加の条項や条件なしに上記のデュアルライセンスで提供されるものとします。

© 2025–2026 LexMount. サードパーティのコンポーネントは [NOTICE](../NOTICE) に記載しています。
