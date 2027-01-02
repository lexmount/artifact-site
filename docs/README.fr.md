<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/artifact-site-banner-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/artifact-site-banner.png">
    <img src="assets/artifact-site-banner.png" alt="artifact-site — Publier, relire, corriger" width="1000">
  </picture>
</p>

<p align="center">
  <a href="../README.md">English</a> |
  <a href="README.zh-CN.md">简体中文</a> |
  <a href="README.ja.md">日本語</a> |
  <a href="README.de.md">Deutsch</a> |
  <strong>Français</strong> |
  <a href="README.es.md">Español</a>
</p>

# Créez ensemble avec l’agent IA de votre choix

Chaque personne peut choisir Codex, Claude Code, Google Antigravity ou tout autre agent. Réunissez vos pages web, rapports et documents dans **un même espace de travail sur votre serveur**.

Une collègue signale une erreur dans un graphique. Vous pouvez confier la correction à un autre agent. **Le lien reste le même et vous conservez les commentaires et l’historique des versions.**

Déposez vos fichiers directement ou autorisez un agent à les publier via la CLI ou MCP.

**[Essayer en ligne](https://yours.page)** · [Démarrer en local](#démarrer-en-local) · [Relecture](#relire-une-version-et-publier-la-suivante) · [Connecter un agent](#connecter-un-agent) · [Formats](#contenus-pris-en-charge) · [Déployer pour une équipe](#déployer-pour-une-équipe) · [Feuille de route](#nouveautés-et-perspectives)

## Pourquoi choisir artifact-site ?

| Vos questions | artifact-site | [Claude Artifacts](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them) | [ChatGPT Sites](https://learn.chatgpt.com/docs/sites) | PDF / ZIP | Hébergement statique |
| --- | --- | --- | --- | --- | --- |
| Quel agent utiliser ? | **Tout agent** via un fichier, la CLI ou MCP | Claude ou Claude Code | ChatGPT ou Codex | Tout outil avec export | Tout générateur de site statique |
| Qui peut prendre le relais ? | **Tout agent que vous autorisez** peut corriger à la même URL | Nouvelle [session Claude Code](https://code.claude.com/docs/en/artifacts) | [Éditeur invité](https://learn.chatgpt.com/docs/sites/publishing-and-sharing) | Détenteur d’une copie | Personne autorisée à déployer |
| Comment relire ? | **Annoter du texte, une image ou une zone du PDF** | [Commenter la création](https://support.claude.com/en/articles/9547008-share-artifacts) | Tester un aperçu privé | Annoter une copie | Envoyer l’URL et ses notes |
| Quelle version s’ouvre ? | **Dernière version ou version figée** selon le lien | Dernière publication de Claude Code | [Version déployée](https://learn.chatgpt.com/docs/sites/managing-a-site) | Copie reçue | Version en ligne |
| Qui héberge ? | **Vous**, en local ou sur un stockage compatible S3 | Anthropic | OpenAI | Chaque destinataire | Votre hébergeur |

<p align="center"><img src="assets/review.gif" alt="Mia sélectionne 42 et écrit dans le volet latéral. Le même lien ouvre la v2 avec 43 inscriptions. Le fil de la v1 indique la version qui corrige le total." width="880"></p>

<p align="center"><em>De 42 à 43 inscriptions. Le même lien ouvre la correction. <a href="assets/review-thread.png">Voir le commentaire sur la v1</a>.</em></p>

Pour essayer sans Docker, téléchargez le [rapport d’exemple](examples/trail-club.html) aux données fictives et déposez-le sur [yours.page](https://yours.page).

## Démarrer en local

Prévoyez Git, Make, Bash, Docker 24+ et Docker Compose 2.24+. Sous Windows, utilisez WSL2 avec l’intégration Docker Desktop. L’application et PostgreSQL tournent dans des conteneurs.

```bash
git clone https://github.com/lexmount/artifact-site.git
cd artifact-site
cp .env.example .env
make build up
```

1. **Publiez sans vous connecter.** Ouvrez [**http://127.0.0.1:4300**](http://127.0.0.1:4300), importez [`docs/examples/trail-club.html`](examples/trail-club.html) depuis le dépôt cloné et gardez le lien du rapport.
2. **Corrigez le chiffre.** Dans une copie du fichier HTML, remplacez 18 par 19 dans la barre de septembre (`--n: 18`) et son libellé (`<span>18</span>`). Passez le total situé après `id="count"` de 42 à 43.
3. **Vérifiez les deux versions.** Dans le même navigateur, ouvrez le rapport et importez la copie via **⋯ → Upload new version**. Rechargez le lien initial pour voir **43**, puis choisissez **v1** dans le menu des versions pour retrouver **42**.

La configuration par défaut limite l’accès à votre ordinateur. Toute personne qui accède au service peut déposer des fichiers. Les nouveaux contenus sont privés par défaut. `make down` arrête les services et conserve les données. [Navigateurs](../CONTRIBUTING.md#browser-support) · Chrome 133+ / Safari 17.4+

## Relire une version et publier la suivante

**Pour commenter, [activez la connexion](../SELFHOST.md#sign-in).** Connectez-vous, importez le rapport initial et autorisez une collègue à commenter. Demandez-lui de se connecter, de sélectionner **42** et de cliquer sur **Add comment** pour écrire « Il y a eu 19 inscriptions en septembre. Peut-on passer le total à 43 ? » Gardez la v1 pour la correction par l’agent.

Chaque [commentaire](COMMENTS.md) reste associé au texte, à l’image ou à la zone du PDF de la version d’origine. Un lien de commentaire seul ne permet ni de modifier le contenu ni d’exporter le code source.

**Partagez sans apparaître dans la liste publique.** Si toute personne disposant du lien peut lire le rapport, choisissez **Sharing → Anyone** et laissez **List in Discover** désactivé. Le lien reste valable si on le transfère. Gardez les rapports confidentiels privés.

<p align="center"><img src="assets/demo.gif" alt="Le lecteur ne peut pas ouvrir le rapport privé. L’auteur autorise l’accès par lien sans inscrire le rapport dans le catalogue public." width="880"></p>

| Objectif | Marche à suivre |
| --- | --- |
| Toujours ouvrir la dernière version | Envoyez le lien principal `/s/SLUG` aux personnes autorisées. |
| Relire précisément la version envoyée | Créez un lien de commentaire indépendant fixé sur cette version. Chaque lien indépendant a sa propre discussion. Révoquez-le séparément, même si vous rendez le lien principal privé. |
| Retrouver la version validée pendant les révisions | Désignez la [version officielle](OFFICIAL-VERSIONS.md). La dernière version, les liens fixes et les autorisations restent inchangés. |
| Annuler une mise à jour | Restaurez une version depuis l’historique. L’ancien contenu devient la nouvelle version courante. |

## Connecter un agent

Vous pouvez importer un fichier sans configurer d’agent. Pour lui confier la publication et les mises à jour, choisissez MCP ou la CLI. Utilisez une adresse accessible à l’agent. Un agent distant ne peut pas joindre votre ordinateur à l’adresse `127.0.0.1`.

Choisissez **Copy prompt for agent** sur votre [page d’accueil](assets/home.png). Les instructions figurent dans `/for-agents`. Votre agent peut lire `/for-agents.md` ou utiliser la [compétence pour agents](AGENT-SKILLS.md).

### Corriger un rapport avec MCP

Remplacez le domaine de `https://reports.example.org/mcp` par le vôtre. Utilisez OAuth ou un jeton personnel. [Aperçus intégrés](MCP.md#inline-previews) · [Relais stdio local](MCP.md#local-mcp-stdio)

Autorisez l’agent à lire la discussion et le code source ainsi qu’à modifier le rapport. Envoyez-lui le lien principal avec cette demande.

> Lis le commentaire sur septembre. Si le rapport a changé depuis la relecture, arrête-toi et montre-moi les différences. Sinon, corrige le graphique et le total, publie à la même adresse et associe la nouvelle version au commentaire. Laisse la discussion ouverte pour vérification.

L’outil MCP `artifact_site_comment_result` associe la v2 au fil de la v1 sans envoyer de réponse ni clore la discussion.

### Publier en ligne de commande

Il vous faut Node 24+ et un serveur avec connexion OIDC. Remplacez l’adresse du serveur et exécutez les commandes à la racine du dépôt. Ignorez `publish` si vous avez déjà importé le rapport.

```bash
npm install -g @artifact-site/cli
artifact-site login --base https://reports.example.org
artifact-site publish docs/examples/trail-club.html
```

Les publications via CLI ou MCP sont privées par défaut. Vérifiez **Sharing** avant d’envoyer le lien.

<details>
<summary>Traiter les commentaires avec la CLI sans écraser une version plus récente</summary>

Après réception du commentaire, lancez les commandes une à une. Remplacez `SLUG` par l’identifiant dans `/s/SLUG` et `THREAD` par un `threadId` de la liste des discussions ouvertes sur la version actuelle. Les responsables du rapport peuvent ajouter `--aggregate --all-versions` avant `--` pour inclure les liens fixes et les anciennes versions.

```bash
artifact-site --json comments list --status open -- SLUG
artifact-site --json comments context -- SLUG THREAD
artifact-site --json export --out source.zip -- SLUG
unzip source.zip -d revised
```

Comparez le champ `scope.versionId` du fil au champ `versionId` de l’export. Si les identifiants correspondent, modifiez `revised/index.html` puis remplacez `BASELINE` par cet identifiant.

```bash
artifact-site update --expected-version BASELINE -- SLUG revised/index.html
```

Si quelqu’un a publié une autre version entre-temps, exportez à nouveau et fusionnez les modifications. Vérifiez le résultat en ouvrant le lien initial.

</details>

<p align="center"><img src="assets/agent.gif" alt="Exemple de CLI avec identifiants fictifs et sorties abrégées. Lire le commentaire, exporter la source, vérifier la version à la mise à jour, puis associer la révision au fil via MCP." width="820"></p>

[Référence CLI](../cli/README.md) · [Outils MCP](MCP.md)

## Contenus pris en charge

Générez les fichiers statiques avant l’envoi. Le serveur ne compile pas vos projets et n’exécute pas leur backend. L’aperçu utilise une iframe isolée sans accès à votre session. Les API externes nécessitent une liste d’autorisation. [Limites d’exécution](../src/content/publish-skill.md)

| Fichier ou dossier | Résultat à l’ouverture |
| --- | --- |
| Un fichier HTML | Une page dans un environnement isolé. Modifiez le texte à l’écran ou le code source et enregistrez une nouvelle version. |
| Un dossier tel que `dist/` ou une archive ZIP, RAR, 7z, TAR, TAR.GZ ou TGZ | Le fichier `index.html` ou `index.htm` à la racine s’ouvre comme page d’accueil. Sinon, le répertoire s’affiche. Il reste accessible via **View files**. |
| PDF | Un lecteur avec navigation par page et mode présentation. La recherche et l’extraction nécessitent une couche de texte. Les documents numérisés ne passent pas automatiquement par une reconnaissance optique. |
| Word ou PowerPoint | Vous pouvez télécharger l’original. Activez Gotenberg pour afficher un aperçu PDF intégré. |

Remplacez les dossiers et les archives dans leur intégralité. La [limite par défaut](../SELFHOST.md#file-packages-and-the-archive-reader) est de 100 Mio par archive compressée. Le téléchargement de l’archive d’origine et l’export des sources au format ZIP nécessitent les droits d’export des sources.

<p align="center"><img src="assets/pdf-review.png" alt="Une personne encadre la barre de mai dans le PDF et demande si la nouvelle ligne express a ouvert ce mois-là." width="880"></p>

**Votre bibliothèque et Explore.** Seuls trois des cinq exemples figurent dans la liste publique. Le PDF privé et le rapport accessible par lien restent dans la bibliothèque.

<p align="center"><img src="assets/library.gif" alt="Filtrer le PDF privé, passer de la liste à la grille et ouvrir Explore pour voir les trois pages répertoriées." width="880"></p>

Les deux vues proposent une recherche par titre. Dans la bibliothèque, classez les contenus par dossier et modifiez plusieurs partages à la fois. Utilisez l’API, la CLI ou MCP pour rechercher du texte indexé auquel vous avez accès.

## Déployer pour une équipe

1. Configurez HTTPS et définissez `ARTIFACT_PUBLIC_URL` dans [`.env`](../.env.example). Avant d’ouvrir l’accès, choisissez `ARTIFACT_CREATE_POLICY=login` avec OIDC pour les comptes ou `token` pour l’automatisation. Vérifiez la configuration avec `make doctor`.
2. Commencez sur [une machine](../SELFHOST.md) avec PostgreSQL et des fichiers locaux. Activez `ARTIFACT_WITH_GOTENBERG=on` pour les aperçus Office. Définissez les quotas et vérifiez les sauvegardes avant d’ouvrir le service.
3. Pour [plusieurs réplicas](../DEPLOY.md), utilisez une base PostgreSQL externe et un stockage partagé compatible S3. Sur AWS, consultez le [guide S3 et RDS avec IAM](../SELFHOST.md#run-on-aws-with-iam-identities).

[Contrôle des accès](RBAC.md) · [Architecture](../ARCHITECTURE.md) · [Sécurité et signalements](../SECURITY.md)

## Nouveautés et perspectives

Ce guide suit `main`. Vous pouvez rechercher une version par numéro et répondre depuis une fiche de discussion. Consultez le [journal des modifications](../CHANGELOG.md) pour votre version.

La comparaison côte à côte et la recherche dans le texte de plusieurs rapports depuis le navigateur sont des propositions de la [feuille de route](../ROADMAP.md).

<p align="center">
  <a href="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml"><img src="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="#licence"><img src="https://img.shields.io/badge/license-Apache--2.0%20OR%20MIT-blue.svg" alt="Licence : Apache-2.0 OR MIT"></a>
  <a href="../.nvmrc"><img src="https://img.shields.io/badge/node-%E2%89%A5%2024-brightgreen.svg" alt="Node 24"></a>
  <a href="../ROADMAP.md"><img src="https://img.shields.io/badge/roadmap-what's%20next-8a5a2b.svg" alt="Feuille de route"></a>
  <a href="https://www.npmjs.com/package/@artifact-site/cli"><img src="https://img.shields.io/npm/v/@artifact-site/cli" alt="npm"></a>
  <a href="https://github.com/lexmount/artifact-site/releases/latest"><img src="https://img.shields.io/github/v/release/lexmount/artifact-site" alt="GitHub Release"></a>
</p>

## Contribuer

Consultez le [guide de développement et de test](../CONTRIBUTING.md). Vous pouvez [signaler un problème](https://github.com/lexmount/artifact-site/issues) ou [discuter de vos usages](https://github.com/lexmount/artifact-site/discussions).

## Licence

Sous licence, au choix,

- Apache License, version 2.0 ([LICENSE-APACHE](../LICENSE-APACHE))
- Licence MIT ([LICENSE-MIT](../LICENSE-MIT))

Sauf déclaration explicite de votre part, toute contribution que vous soumettez intentionnellement pour inclusion dans ce projet est placée sous cette double licence, sans conditions supplémentaires.

© 2025–2026 LexMount. Les composants tiers sont listés dans [NOTICE](../NOTICE).
