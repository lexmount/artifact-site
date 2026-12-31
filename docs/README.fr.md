<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/artifact-site-banner-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/artifact-site-banner.png">
    <img src="assets/artifact-site-banner.png" alt="artifact-site — Un espace commun pour les pages et documents générés par l'IA, sur votre propre serveur. Open source, auto-hébergé, prêt pour les agents." width="1000">
  </picture>
</p>

<h1 align="center">artifact-site</h1>

<p align="center">
  <a href="../README.md">English</a> |
  <a href="README.zh-CN.md">简体中文</a> |
  <a href="README.ja.md">日本語</a> |
  <a href="README.de.md">Deutsch</a> |
  <strong>Français</strong> |
  <a href="README.es.md">Español</a>
</p>

<p align="center">
  <a href="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml"><img src="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="#licence"><img src="https://img.shields.io/badge/license-Apache--2.0%20OR%20MIT-blue.svg" alt="Licence : Apache-2.0 OR MIT"></a>
  <a href="../.nvmrc"><img src="https://img.shields.io/badge/node-%E2%89%A5%2024-brightgreen.svg" alt="Node 24"></a>
  <a href="../ROADMAP.md"><img src="https://img.shields.io/badge/roadmap-what's%20next-8a5a2b.svg" alt="Feuille de route"></a>
  <a href="https://www.npmjs.com/package/@artifact-site/cli"><img src="https://img.shields.io/npm/v/@artifact-site/cli" alt="npm"></a>
  <a href="https://github.com/lexmount/artifact-site/releases/latest"><img src="https://img.shields.io/github/v/release/lexmount/artifact-site" alt="GitHub Release"></a>
</p>

**Publiez une page ou un document une fois, puis gardez le même lien au fil des révisions.**

artifact-site est un espace de travail auto-hébergé pour vos créations et celles de vos agents d’IA. Déposez un tableau de bord, un site statique ou un PDF. Une personne peut commenter un graphique à l’endroit précis qui l’intéresse. Confiez ensuite la discussion et la version d’origine à un agent pour corriger le rapport. Votre équipe retrouvera la nouvelle version à la même adresse.

[Essayer la version cloud](https://yours.lexmount.com/artifact-site) · [Démarrer en local](#démarrer-en-local) · [Connecter un agent](#connecter-un-agent) · [Déployer pour une équipe](#déployer-pour-une-équipe) · [Feuille de route](#nouveautés-et-perspectives)

Les fichiers déposés anonymement sur la version cloud expirent après quelques jours. Connectez-vous avant le dépôt pour conserver votre travail.

<p align="center"><img src="assets/demo.gif" alt="Dépôt d’un tableau de bord, ouverture de l’aperçu et copie du lien dans les paramètres de partage" width="820"></p>

## Démarrer en local

Prévoyez Git, Make, Bash, Docker 24 ou plus récent et Docker Compose 2.24 ou plus récent. Sous Windows, utilisez WSL2 avec l’intégration Docker Desktop. Ces commandes clonent le dépôt, construisent une image qui inclut Node et lancent une base PostgreSQL locale.

```bash
git clone https://github.com/lexmount/artifact-site.git
cd artifact-site
cp .env.example .env
make build up
```

Ouvrez **[http://127.0.0.1:4300](http://127.0.0.1:4300)** et déposez un fichier. Pour essayer avec un exemple, exécutez cette commande puis déposez `report.html`.

```bash
echo '<!doctype html><meta charset="utf-8"><title>Rapport trimestriel</title><h1>42 inscriptions</h1>' > report.html
```

Remplacez `42` par `43` et déposez **une nouvelle version sur le même site**. Rouvrez le lien initial pour voir la modification, puis retrouvez la première ébauche dans l’historique.

La configuration fournie limite l’accès à cet ordinateur. Toute personne pouvant joindre le service peut publier. Les nouveaux sites sont privés par défaut. Réglez les accès avant d’inviter votre équipe. `make down` arrête les services et conserve les données. [Navigateurs compatibles](../CONTRIBUTING.md#browser-support) · Chrome 133+ / Safari 17.4+

## Contenus pris en charge

| Fichier ou dossier | Résultat à l’ouverture |
| --- | --- |
| Un fichier HTML | Une page dans un environnement isolé. Modifiez le texte à l’écran ou le code source et enregistrez une nouvelle version. |
| Un dossier tel que `dist/` ou une archive ZIP, RAR, 7z, TAR, TAR.GZ ou TGZ | Le fichier `index.html` ou `index.htm` à la racine s’ouvre automatiquement, y compris si un seul dossier contient l’ensemble. Sinon, la liste des fichiers apparaît. Depuis la page d’accueil, **View files** permet de revenir à la liste. |
| PDF | Un lecteur avec navigation par page et mode présentation. La recherche et l’extraction nécessitent une couche de texte. Les documents numérisés ne passent pas automatiquement par une reconnaissance optique. |
| Word ou PowerPoint | Vous pouvez télécharger l’original. Activez Gotenberg pour afficher un aperçu PDF intégré. |

Générez les fichiers statiques de vos projets web avant l’envoi. Le serveur ne compile pas les projets et n’exécute pas de logique applicative côté serveur pour les pages déposées. Les aperçus fonctionnent dans une iframe isolée de la session de la plateforme. Les API externes doivent figurer dans une liste d’autorisation. Consultez les [limites d’exécution](../src/content/publish-skill.md).

Remplacez les dossiers et les archives dans leur intégralité. La [limite par défaut](../SELFHOST.md#file-packages-and-the-archive-reader) est de 100 Mio par archive compressée. Le téléchargement de l’archive d’origine et l’export des sources au format ZIP nécessitent les droits d’export des sources.

## Relire une version et publier la suivante

Si les chiffres d’un rapport trimestriel évoluent encore, choisissez le lien en fonction de la version que le destinataire doit voir.

| Objectif | Marche à suivre |
| --- | --- |
| Toujours ouvrir la dernière version | Partagez le lien principal `/s/SLUG`. Le mode `unlisted` donne accès aux personnes qui ont le lien. Le mode `public` permet aussi de découvrir le site dans les listes publiques. |
| Relire précisément la version envoyée | Créez un lien de commentaire indépendant fixé sur cette version. Chaque lien indépendant a sa propre discussion. Révoquez-le séparément, même si vous rendez le lien principal privé. |
| Retrouver la version validée pendant les révisions | Désignez la [version officielle](OFFICIAL-VERSIONS.md). La dernière version, les liens fixes et les autorisations restent inchangés. |
| Annuler une mise à jour | Restaurez une version depuis l’historique. L’ancien contenu devient la nouvelle version courante. |

Les personnes autorisées à commenter peuvent sélectionner du texte, désigner un point sur une image ou délimiter une zone sur une page PDF. Réponses, mentions et notifications dans la boîte de réception permettent de suivre la discussion. Les [commentaires](COMMENTS.md) gardent leur version et leur emplacement d’origine.

Classez les contenus dans des dossiers et retrouvez-les avec la recherche en texte intégral. Les résultats respectent les droits d’accès. Un lien de commentaire seul ne donne aucun droit de consultation des sources ni de modification.

## Connecter un agent

Utilisez une adresse accessible à l’agent. Un agent distant ne peut pas atteindre votre ordinateur via `127.0.0.1`.

- **Guide ou compétence** — Ouvrez `/for-agents` sur votre serveur pour obtenir les instructions. L’agent peut lire `/for-agents.md` directement ou installer la [compétence pour agents](AGENT-SKILLS.md).
- **MCP** — Remplacez le nom d’hôte dans `https://reports.example.org/mcp`. Les clients distants peuvent utiliser OAuth ou un jeton personnel. Les clients compatibles peuvent afficher des [aperçus intégrés](MCP.md#inline-previews) si cette option est activée. La CLI fournit aussi un [relais stdio local](MCP.md#local-mcp-stdio).
- **CLI** — Cet exemple suppose Node 24 ou plus récent et un serveur avec connexion OIDC. Remplacez l’adresse par celle de votre serveur.

```bash
npm install -g @artifact-site/cli
artifact-site login --base https://reports.example.org
artifact-site publish dist/ --title "Quarterly report"
```

La CLI et MCP publient en privé par défaut. Pour donner accès à toute personne disposant du lien principal, utilisez `artifact-site visibility SLUG unlisted` ou réglez la visibilité sur `unlisted` avec `artifact_site_set_visibility`.

<details>
<summary>Voir un agent publier un dossier</summary>

<p align="center"><img src="assets/agent.gif" alt="Un agent de programmation publie un dossier de fichiers compilés avec la CLI et renvoie le lien" width="820"></p>

</details>

Pour travailler à partir des retours, remplacez `SLUG` par l’identifiant du site et `THREAD` par celui d’une discussion de la liste. Par défaut, la première commande affiche les discussions ouvertes sur la version courante. Les gestionnaires du site peuvent ajouter `--aggregate --all-versions` à la commande de liste pour inclure les retours des liens fixes et des versions antérieures.

```bash
artifact-site comments list SLUG --status open --json
artifact-site comments context SLUG THREAD --json
artifact-site export SLUG --out source.zip --json
```

Vérifiez quelle version la personne a commentée. Décompressez le dernier export dans `revised/`, apportez les corrections et remplacez `BASELINE` par le champ `versionId` de cet export.

```bash
artifact-site update SLUG revised/ --expected-version BASELINE
```

Si quelqu’un a publié entre-temps, récupérez la dernière version et fusionnez les modifications. Vérifiez le résultat en ouvrant le lien principal. [Référence CLI](../cli/README.md) · [Outils MCP](MCP.md)

## Déployer pour une équipe

1. Configurez `ARTIFACT_PUBLIC_URL` et la politique de publication dans [`.env`](../.env.example), puis mettez en place HTTPS. Choisissez `login` avec OIDC pour les comptes ou `token` pour l’automatisation. Vérifiez la configuration avec `make doctor`.
2. Commencez sur [une machine](../SELFHOST.md) avec PostgreSQL et des fichiers locaux. Activez `ARTIFACT_WITH_GOTENBERG=on` pour les aperçus Office. Définissez les quotas et vérifiez les sauvegardes avant d’ouvrir le service.
3. Pour [plusieurs réplicas](../DEPLOY.md), utilisez une base PostgreSQL externe et un stockage partagé compatible S3. Sur AWS, consultez le [guide S3 et RDS avec IAM](../SELFHOST.md#run-on-aws-with-iam-identities).

[Contrôle des accès](RBAC.md) · [Architecture](../ARCHITECTURE.md) · [Sécurité et signalements](../SECURITY.md)

## Nouveautés et perspectives

Ce guide suit la branche `main`. Comparez les versions installées du serveur et de la CLI au [journal des modifications](../CHANGELOG.md). Les changements récents incluent l’ouverture automatique des pages d’accueil des dossiers, les aperçus facultatifs dans MCP Apps et la prise en charge d’AWS IAM. Ils améliorent aussi la lecture des PDF dans les anciennes WebViews, l’envoi sur petit écran et le positionnement des commentaires au retour dans un onglet.

La [feuille de route](../ROADMAP.md) présente des pistes pour les envois volumineux et la relecture entre versions, dont la comparaison côte à côte. Aucune date de sortie n’est fixée pour ces propositions.

## Contribuer

Consultez le [guide de développement et de test](../CONTRIBUTING.md). Vous pouvez [signaler un problème](https://github.com/lexmount/artifact-site/issues) ou [discuter de vos usages](https://github.com/lexmount/artifact-site/discussions).

## Licence

Sous licence, au choix,

- Apache License, version 2.0 ([LICENSE-APACHE](../LICENSE-APACHE))
- Licence MIT ([LICENSE-MIT](../LICENSE-MIT))

Sauf déclaration explicite de votre part, toute contribution que vous soumettez intentionnellement pour inclusion dans ce projet est placée sous cette double licence, sans conditions supplémentaires.

© 2025–2026 LexMount. Les composants tiers sont listés dans [NOTICE](../NOTICE).
