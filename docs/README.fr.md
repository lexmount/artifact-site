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

# Publiez un rapport et commentez-le sur la page

Avec **artifact-site**, hébergez sur votre serveur des pages HTML interactives, des sites statiques et des documents. Un lien suffit pour tester la page et commenter un passage précis. Publiez la correction à la même adresse, vous-même ou avec votre agent IA.

[Démarrer en local](#démarrer-en-local) · [Rapport d’exemple](examples/trail-club.html) · [Connecter un agent](#connecter-un-agent) · [Déployer pour une équipe](#déployer-pour-une-équipe) · [Feuille de route](#nouveautés-et-perspectives)

<p align="center"><img src="assets/review.gif" alt="Mia sélectionne 42 et écrit dans le volet latéral. Le même lien ouvre la v2 avec 43 inscriptions. Le fil de la v1 indique la version qui corrige le total." width="880"></p>

<p align="center"><em><strong>De 42 à 43 inscriptions.</strong> Mia repère un oubli en septembre. L’auteur publie la v2 via la CLI et l’associe via MCP au <a href="assets/review-thread.png">commentaire de Mia sur la v1</a>. Le fil reste ouvert pour qu’elle puisse vérifier la correction.</em></p>

## Quel mode de partage choisir ?

Envoyez un fichier pour conserver une copie hors ligne. Un hébergement statique suffit pour présenter un site terminé. Choisissez **artifact-site** pour signaler un problème à un endroit précis et vérifier la correction.

| Objectif | **artifact-site** | Pièce jointe PDF ou ZIP | Hébergement statique de base |
| --- | --- | --- | --- |
| **Consulter** | Utiliser la page ou lire le PDF dans le navigateur | Ouvrir le PDF ou extraire le ZIP | Visiter le site déployé |
| **Commenter** | Sélectionner du texte, désigner une image ou encadrer une zone du PDF | Annoter une copie | Envoyer l’URL et décrire le problème |
| **Figer une version** | Créer un lien dédié à cette version avec son propre fil | Garder le fichier initial | Conserver l’URL du déploiement si disponible |
| **Corriger** | Garder la même URL et associer la révision au commentaire | Envoyer une nouvelle copie | Redéployer et prévenir les lecteurs |
| **Restaurer** | Reprendre un ancien contenu dans une nouvelle version | Renvoyer une copie | Restaurer le déploiement ou reconstruire le site |
| **Gérer l’accès** | Séparer accès et référencement public, révoquer les liens individuels | Les destinataires gardent leurs copies | Configurer les règles de l’hébergeur |
| **Utiliser un agent** | Lire les retours, exporter les sources et vérifier la version à la mise à jour via la CLI ou MCP | Fournir les fichiers et les retours | Relier les outils de déploiement et de suivi |

## Démarrer en local

Prévoyez Git, Make, Bash, Docker 24 ou plus récent et Docker Compose 2.24 ou plus récent. Sous Windows, utilisez WSL2 avec l’intégration Docker Desktop. Ces commandes clonent le dépôt, construisent une image qui inclut Node et lancent une base PostgreSQL locale.

```bash
git clone https://github.com/lexmount/artifact-site.git
cd artifact-site
cp .env.example .env
make build up
```

Ouvrez **[http://127.0.0.1:4300](http://127.0.0.1:4300)**. Glissez le [rapport du club de randonnée](examples/trail-club.html) depuis le dépôt cloné et confirmez l’envoi. Ce fichier HTML autonome contient des données fictives.

**Essayez une mise à jour sans compte.** Dans le HTML, faites passer de 18 à 19 la valeur de septembre et celle de la barre, puis de 42 à 43 le total. Dans le même navigateur, envoyez une nouvelle version du même site. Rouvrez le lien et revenez à la v1 pour retrouver 42. Même la personne qui a envoyé le fichier doit se connecter pour commenter.

La configuration fournie limite l’accès à cet ordinateur. Toute personne pouvant joindre le service peut publier. Les nouveaux sites sont privés par défaut. Réglez les accès avant d’inviter votre équipe. `make down` arrête les services et conserve les données. [Navigateurs compatibles](../CONTRIBUTING.md#browser-support) · Chrome 133+ / Safari 17.4+

## Contenus pris en charge

| Fichier ou dossier | Résultat à l’ouverture |
| --- | --- |
| Un fichier HTML | Une page dans un environnement isolé. Modifiez le texte à l’écran ou le code source et enregistrez une nouvelle version. |
| Un dossier tel que `dist/` ou une archive ZIP, RAR, 7z, TAR, TAR.GZ ou TGZ | Le fichier `index.html` ou `index.htm` à la racine s’ouvre automatiquement, y compris si un seul dossier contient l’ensemble. Sinon, la liste des fichiers apparaît. Depuis la page d’accueil, **View files** permet de revenir à la liste. |
| PDF | Un lecteur avec navigation par page et mode présentation. La recherche et l’extraction nécessitent une couche de texte. Les documents numérisés ne passent pas automatiquement par une reconnaissance optique. |
| Word ou PowerPoint | Vous pouvez télécharger l’original. Activez Gotenberg pour afficher un aperçu PDF intégré. |

<p align="center"><img src="assets/pdf-review.png" alt="Une personne encadre la barre de mai dans le PDF et demande si la nouvelle ligne express a ouvert ce mois-là." width="880"></p>

Générez les fichiers statiques de vos projets web avant l’envoi. Le serveur ne compile pas les projets et n’exécute pas de logique applicative côté serveur pour les pages déposées. Les aperçus fonctionnent dans une iframe isolée de la session de la plateforme. Les API externes doivent figurer dans une liste d’autorisation. Consultez les [limites d’exécution](../src/content/publish-skill.md).

Remplacez les dossiers et les archives dans leur intégralité. La [limite par défaut](../SELFHOST.md#file-packages-and-the-archive-reader) est de 100 Mio par archive compressée. Le téléchargement de l’archive d’origine et l’export des sources au format ZIP nécessitent les droits d’export des sources.

## Relire une version et publier la suivante

**Partager sans figurer dans le catalogue.** Dans **Sharing**, vérifiez qui peut ouvrir le rapport avant de copier le lien. Ici, le lecteur obtient l’accès et le rapport reste absent du catalogue **Explore**.

<p align="center"><img src="assets/demo.gif" alt="Le lecteur ne peut pas ouvrir le rapport privé. L’auteur autorise l’accès par lien sans inscrire le rapport dans le catalogue public." width="880"></p>

**Essayez à deux.** Connectez-vous à un serveur où l’authentification est configurée et déposez le rapport original. Autorisez une autre personne connectée à commenter. Demandez-lui de sélectionner **42**, de cliquer sur **Add comment** et d’écrire dans le volet latéral. Lisez son commentaire avant de publier la v2.

Si les chiffres d’un rapport trimestriel évoluent encore, choisissez le lien en fonction de la version que le destinataire doit voir.

| Objectif | Marche à suivre |
| --- | --- |
| Toujours ouvrir la dernière version | Partagez le lien principal `/s/SLUG`. Dans **Sharing**, choisissez **Anyone** pour autoriser l’accès par lien (`unlisted`). Activez **List in Discover** pour référencer aussi le site dans le catalogue public (`public`). |
| Relire précisément la version envoyée | Créez un lien de commentaire indépendant fixé sur cette version. Chaque lien indépendant a sa propre discussion. Révoquez-le séparément, même si vous rendez le lien principal privé. |
| Retrouver la version validée pendant les révisions | Désignez la [version officielle](OFFICIAL-VERSIONS.md). La dernière version, les liens fixes et les autorisations restent inchangés. |
| Annuler une mise à jour | Restaurez une version depuis l’historique. L’ancien contenu devient la nouvelle version courante. |

Les personnes autorisées à commenter peuvent sélectionner du texte, désigner un point sur une image ou délimiter une zone sur une page PDF. Réponses, mentions et notifications dans la boîte de réception permettent de suivre la discussion. Les [commentaires](COMMENTS.md) gardent leur version et leur emplacement d’origine.

**Cinq éléments dans la bibliothèque, trois dans Explore.** Dans **My artifacts**, utilisez **Filter and sort** pour isoler le PDF privé. Retirez le filtre et passez à la grille. Seules les trois pages répertoriées figurent dans **Explore**. Le rapport partagé uniquement par lien en reste exclu.

Les deux vues permettent la recherche par titre. La bibliothèque permet aussi de classer les éléments par dossier et de modifier le partage de plusieurs éléments à la fois.

<p align="center"><img src="assets/library.gif" alt="Filtrer le PDF privé, passer de la liste à la grille et ouvrir Explore pour voir les trois pages répertoriées." width="880"></p>

L’API, la CLI et MCP recherchent dans les textes indexés accessibles à votre compte. Un lien de commentaire seul ne donne accès ni au code source ni à la modification.

## Connecter un agent

Donnez à votre propre agent une adresse de serveur accessible depuis son environnement. Un client distant ne peut pas joindre votre ordinateur via `127.0.0.1`.

- **Guide ou compétence** — Ouvrez `/for-agents` sur votre serveur pour obtenir les instructions. L’agent peut lire `/for-agents.md` directement ou installer la [compétence pour agents](AGENT-SKILLS.md).
- **MCP** — Remplacez le nom d’hôte dans `https://reports.example.org/mcp`. Les clients distants peuvent utiliser OAuth ou un jeton personnel. Les clients compatibles peuvent afficher des [aperçus intégrés](MCP.md#inline-previews) si cette option est activée. La CLI fournit aussi un [relais stdio local](MCP.md#local-mcp-stdio).
- **CLI** — Cet exemple suppose Node 24 ou plus récent et un serveur avec connexion OIDC. Remplacez l’adresse par celle de votre serveur.

Pour la relecture en équipe, envoyez le lien principal et cette consigne à un agent MCP autorisé à lire la discussion et le code source et à modifier la page.

> Lis le commentaire sur les inscriptions de septembre et vérifie la version concernée. Si une nouvelle version a été publiée depuis, arrête-toi et montre-moi les différences. Sinon, corrige le graphique et le total, publie à la même adresse et associe la nouvelle version au fil. Laisse-le ouvert pour vérification.

Votre agent peut lire les retours et associer la correction avec `artifact_site_comment_result`. Cette action ne publie aucune réponse et laisse le fil ouvert. Pour répondre, utilisez l’interface web.

**Vous préférez la CLI ?** Exécutez ces commandes à la racine du dépôt. Si le rapport existe déjà, sautez la publication. Pour un nouveau rapport, partagez-le et attendez les retours avant de les consulter.

```bash
npm install -g @artifact-site/cli
artifact-site login --base https://reports.example.org
artifact-site publish docs/examples/trail-club.html
```

La CLI et MCP publient en privé par défaut. Pour donner accès à toute personne disposant du lien principal, utilisez `artifact-site visibility SLUG unlisted` ou réglez la visibilité sur `unlisted` avec `artifact_site_set_visibility`.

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

<p align="center"><img src="assets/agent.gif" alt="Exemple de CLI avec identifiants fictifs et sorties abrégées. Lire le commentaire, exporter la source, vérifier la version à la mise à jour, puis associer la révision au fil via MCP." width="820"></p>

Si quelqu’un a publié entre-temps, récupérez la dernière version et fusionnez les modifications. Vérifiez le résultat en ouvrant le lien principal. [Référence CLI](../cli/README.md) · [Outils MCP](MCP.md)

## Déployer pour une équipe

1. Configurez `ARTIFACT_PUBLIC_URL` et la politique de publication dans [`.env`](../.env.example), puis mettez en place HTTPS. Choisissez `login` avec OIDC pour les comptes ou `token` pour l’automatisation. Vérifiez la configuration avec `make doctor`.
2. Commencez sur [une machine](../SELFHOST.md) avec PostgreSQL et des fichiers locaux. Activez `ARTIFACT_WITH_GOTENBERG=on` pour les aperçus Office. Définissez les quotas et vérifiez les sauvegardes avant d’ouvrir le service.
3. Pour [plusieurs réplicas](../DEPLOY.md), utilisez une base PostgreSQL externe et un stockage partagé compatible S3. Sur AWS, consultez le [guide S3 et RDS avec IAM](../SELFHOST.md#run-on-aws-with-iam-identities).

[Contrôle des accès](RBAC.md) · [Architecture](../ARCHITECTURE.md) · [Sécurité et signalements](../SECURITY.md)

<p align="center">
  <a href="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml"><img src="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="#licence"><img src="https://img.shields.io/badge/license-Apache--2.0%20OR%20MIT-blue.svg" alt="Licence : Apache-2.0 OR MIT"></a>
  <a href="../.nvmrc"><img src="https://img.shields.io/badge/node-%E2%89%A5%2024-brightgreen.svg" alt="Node 24"></a>
  <a href="../ROADMAP.md"><img src="https://img.shields.io/badge/roadmap-what's%20next-8a5a2b.svg" alt="Feuille de route"></a>
  <a href="https://www.npmjs.com/package/@artifact-site/cli"><img src="https://img.shields.io/npm/v/@artifact-site/cli" alt="npm"></a>
  <a href="https://github.com/lexmount/artifact-site/releases/latest"><img src="https://img.shields.io/github/v/release/lexmount/artifact-site" alt="GitHub Release"></a>
</p>

## Nouveautés et perspectives

Ce guide suit `main`. Sur la [page d’accueil](assets/home.png), choisissez **Upload your work** ou **Copy prompt for agent**. Dans la visionneuse, recherchez une version par numéro ou répondez depuis la fiche de discussion. Consultez le [journal des modifications](../CHANGELOG.md) pour votre version.

La [feuille de route](../ROADMAP.md) présente des propositions comme la comparaison côte à côte et la recherche dans le texte des rapports depuis le navigateur. Les exemples utilisent les fonctions disponibles aujourd’hui.

## Contribuer

Consultez le [guide de développement et de test](../CONTRIBUTING.md). Vous pouvez [signaler un problème](https://github.com/lexmount/artifact-site/issues) ou [discuter de vos usages](https://github.com/lexmount/artifact-site/discussions).

## Licence

Sous licence, au choix,

- Apache License, version 2.0 ([LICENSE-APACHE](../LICENSE-APACHE))
- Licence MIT ([LICENSE-MIT](../LICENSE-MIT))

Sauf déclaration explicite de votre part, toute contribution que vous soumettez intentionnellement pour inclusion dans ce projet est placée sous cette double licence, sans conditions supplémentaires.

© 2025–2026 LexMount. Les composants tiers sont listés dans [NOTICE](../NOTICE).
