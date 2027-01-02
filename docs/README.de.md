<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/artifact-site-banner-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/artifact-site-banner.png">
    <img src="assets/artifact-site-banner.png" alt="artifact-site — Veröffentlichen, prüfen, überarbeiten" width="1000">
  </picture>
</p>

<p align="center">
  <a href="../README.md">English</a> |
  <a href="README.zh-CN.md">简体中文</a> |
  <a href="README.ja.md">日本語</a> |
  <strong>Deutsch</strong> |
  <a href="README.fr.md">Français</a> |
  <a href="README.es.md">Español</a>
</p>

# Gemeinsam kreativ mit dem KI-Agenten Ihrer Wahl

Jeder im Team kann Codex, Claude Code, Google Antigravity oder einen anderen Agenten wählen. Ihre Webseiten, Berichte und Dokumente kommen **an einem Ort auf Ihrem eigenen Server** zusammen.

Eine Kollegin markiert eine falsche Zahl im Diagramm. Sie können einen anderen Agenten mit der Korrektur beauftragen. **Der Link bleibt gleich, Kommentare und frühere Versionen bleiben erhalten.**

Laden Sie Dateien direkt hoch oder erlauben Sie einem Agenten, sie per CLI oder MCP zu veröffentlichen.

**[Online testen](https://yours.page)** · [Lokal starten](#lokal-starten) · [Feedback](#eine-version-prüfen-und-die-nächste-veröffentlichen) · [Agenten verbinden](#einen-agenten-verbinden) · [Dateiformate](#unterstützte-inhalte) · [Für Teams einrichten](#für-ein-team-einrichten) · [Roadmap](#aktueller-stand-und-ausblick)

## Warum artifact-site?

| Ihre Frage | artifact-site | [Claude Artifacts](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them) | [ChatGPT Sites](https://learn.chatgpt.com/docs/sites) | PDF / ZIP | Statisches Hosting |
| --- | --- | --- | --- | --- | --- |
| Welche Agenten kann ich nutzen? | **Alle Agenten** per Datei, CLI oder MCP | Claude oder Claude Code | ChatGPT oder Codex | Tools mit Dateiexport | Generatoren für statische Websites |
| Wer kann übernehmen? | **Jeder von Ihnen autorisierte Agent** kann unter derselben URL aktualisieren | Neue [Claude Code-Sitzung](https://code.claude.com/docs/en/artifacts) | [Eingeladene Bearbeiter](https://learn.chatgpt.com/docs/sites/publishing-and-sharing) | Wer eine Kopie hat | Wer veröffentlichen darf |
| Wie prüfe ich die Inhalte? | **Text, Bilder oder PDF-Bereiche markieren** | [Artefakt kommentieren](https://support.claude.com/en/articles/9547008-share-artifacts) | Private Vorschau testen | Kopie kommentieren | URL und Hinweise senden |
| Welche Version öffnet sich? | Je nach Link **aktuelle oder feste Fassung** | Letzte Veröffentlichung mit Claude Code | [Bereitgestellte Version](https://learn.chatgpt.com/docs/sites/managing-a-site) | Erhaltene Kopie | Aktueller Stand |
| Wer hostet die Inhalte? | **Sie selbst**, lokal oder mit S3-kompatiblem Speicher | Anthropic | OpenAI | Empfänger | Ihr Hostinganbieter |

<p align="center"><img src="assets/review.gif" alt="Mia markiert die 42 und kommentiert sie in der Seitenleiste. Derselbe Link öffnet v2 mit 43 Anmeldungen. Im ursprünglichen Thread auf v1 ist v2 vermerkt." width="880"></p>

<p align="center"><em>42 → 43 Anmeldungen. Derselbe Link öffnet die Korrektur. <a href="assets/review-thread.png">Kommentar zum Entwurf ansehen</a>.</em></p>

Auch ohne Docker können Sie den [Beispielbericht](examples/trail-club.html) mit fiktiven Daten herunterladen und auf [yours.page](https://yours.page) hochladen.

## Lokal starten

Sie brauchen Git, Make, Bash, Docker 24+ und Docker Compose 2.24+. Unter Windows verwenden Sie WSL2 mit Docker-Desktop-Integration. Die Anwendung und PostgreSQL laufen in Containern.

```bash
git clone https://github.com/lexmount/artifact-site.git
cd artifact-site
cp .env.example .env
make build up
```

1. **Ohne Anmeldung veröffentlichen.** Öffnen Sie [**http://127.0.0.1:4300**](http://127.0.0.1:4300) und laden Sie [`docs/examples/trail-club.html`](examples/trail-club.html) aus dem geklonten Repository hoch. Merken Sie sich den Link zum Bericht.
2. **Zahl korrigieren.** Ändern Sie in einer Kopie der HTML-Datei für September die 18 in `--n: 18` und `<span>18</span>` jeweils in 19. Erhöhen Sie die Summe nach `id="count"` von 42 auf 43.
3. **Beide Versionen prüfen.** Öffnen Sie den Bericht im selben Browser und laden Sie die Kopie über **⋯ → Upload new version** hoch. Laden Sie den ursprünglichen Link neu. Jetzt sehen Sie **43**, nach Auswahl von **v1** im Versionsmenü wieder **42**.

Die Beispielkonfiguration ist nur lokal erreichbar. Wer den Dienst erreicht, kann Dateien hochladen. Neue Inhalte sind standardmäßig privat. `make down` stoppt die Dienste und behält die Daten. [Browser](../CONTRIBUTING.md#browser-support) · Chrome 133+ / Safari 17.4+

## Eine Version prüfen und die nächste veröffentlichen

**Für Kommentare zuerst die [Anmeldung einrichten](../SELFHOST.md#sign-in).** Melden Sie sich an, laden Sie den ursprünglichen Bericht hoch und erteilen Sie einer Kollegin Kommentarrechte. Sie meldet sich an, markiert **42** und schreibt über **Add comment** „Im September waren es 19 Anmeldungen. Können wir die Summe auf 43 ändern?“ Lassen Sie v1 für die Überarbeitung durch den Agenten unverändert.

[Kommentare](COMMENTS.md) bleiben mit der Textstelle, dem Bild oder dem PDF-Ausschnitt der jeweiligen Version verknüpft. Ein Kommentarlink allein erlaubt weder das Bearbeiten noch den Export des Quelltexts.

**Per Link teilen, ohne den Bericht aufzulisten.** Wenn alle mit dem Link den Bericht lesen dürfen, wählen Sie **Sharing → Anyone** und lassen **List in Discover** deaktiviert. Auch weitergeleitete Links funktionieren. Halten Sie vertrauliche Berichte privat.

<p align="center"><img src="assets/demo.gif" alt="Die private Seite bleibt gesperrt, bis der Autor den Zugriff per Link erlaubt. Sie erscheint weiterhin nicht im öffentlichen Verzeichnis." width="880"></p>

| Ziel | Vorgehen |
| --- | --- |
| Immer die aktuelle Version lesen | Geben Sie den Hauptlink `/s/SLUG` an Leseberechtigte weiter. |
| Genau den verschickten Entwurf prüfen | Erstellen Sie einen separaten Kommentarlink für diese Version. Jeder separate Link hat eine eigene Diskussion. Widerrufen Sie ihn gesondert, auch wenn Sie den Hauptlink auf privat stellen. |
| Die freigegebene Fassung während weiterer Änderungen finden | Kennzeichnen Sie die Fassung als [offizielle Version](OFFICIAL-VERSIONS.md). Die neueste Version, feste Links und Zugriffsrechte bleiben unverändert. |
| Eine Änderung zurücknehmen | Stellen Sie den früheren Inhalt über den Versionsverlauf wieder her. Er wird zur neuen aktuellen Version. |

## Einen Agenten verbinden

Für das Hochladen von Dateien brauchen Sie keinen Agenten einzurichten. Soll er selbst veröffentlichen oder überarbeiten, nutzen Sie MCP oder die CLI. Der Server muss vom Agenten aus erreichbar sein. Ein entfernter Agent erreicht Ihren Rechner nicht unter `127.0.0.1`.

Wählen Sie auf Ihrer [Startseite](assets/home.png) **Copy prompt for agent**. Die Anleitung steht unter `/for-agents`. Der Agent kann `/for-agents.md` lesen oder den [Agenten-Skill](AGENT-SKILLS.md) nutzen.

### Einen Bericht per MCP überarbeiten

Ersetzen Sie den Hostnamen in `https://reports.example.org/mcp` und verbinden Sie sich per OAuth oder mit einem persönlichen Token. [Eingebettete Vorschau](MCP.md#inline-previews) · [Lokale Weiterleitung über stdio](MCP.md#local-mcp-stdio)

Geben Sie dem Agenten Lesezugriff auf die Diskussion und den Quelltext sowie Bearbeitungsrechte. Senden Sie ihm den Hauptlink und diese Bitte.

> Lies den Kommentar zum September. Falls der Bericht seit der Prüfung geändert wurde, halte an und zeige mir die Unterschiede. Andernfalls korrigiere Diagramm und Summe, veröffentliche unter derselben URL und verknüpfe die neue Version mit dem Kommentar. Lass die Diskussion zur Prüfung offen.

Mit `artifact_site_comment_result` verknüpft der Agent über MCP die v2 mit der Diskussion zu v1, ohne zu antworten oder sie zu schließen.

### Per CLI veröffentlichen

Sie benötigen Node 24+ und einen Server mit OIDC-Anmeldung. Ersetzen Sie die Serveradresse und führen Sie die Befehle im Stammverzeichnis des Repositorys aus. Überspringen Sie `publish`, wenn der Bericht schon vorliegt.

```bash
npm install -g @artifact-site/cli
artifact-site login --base https://reports.example.org
artifact-site publish docs/examples/trail-club.html
```

CLI und MCP veröffentlichen standardmäßig privat. Prüfen Sie vor dem Versenden des Links die Einstellungen unter **Sharing**.

<details>
<summary>Feedback per CLI umsetzen, ohne neuere Änderungen zu überschreiben</summary>

Führen Sie die Befehle nach Eingang eines Kommentars einzeln aus. Ersetzen Sie `SLUG` durch die Kennung aus `/s/SLUG` und `THREAD` durch eine `threadId` aus der Liste der offenen Diskussionen zur aktuellen Version. Wer den Bericht verwaltet, kann vor `--` die Optionen `--aggregate --all-versions` ergänzen, um auch feste Links und ältere Entwürfe einzubeziehen.

```bash
artifact-site --json comments list --status open -- SLUG
artifact-site --json comments context -- SLUG THREAD
artifact-site --json export --out source.zip -- SLUG
unzip source.zip -d revised
```

Vergleichen Sie die `scope.versionId` der Diskussion mit der `versionId` des Exports. Stimmen sie überein, bearbeiten Sie `revised/index.html` und ersetzen Sie `BASELINE` durch diese ID.

```bash
artifact-site update --expected-version BASELINE -- SLUG revised/index.html
```

Hat jemand inzwischen eine neue Version veröffentlicht, exportieren Sie erneut und führen Sie die Änderungen zusammen. Prüfen Sie das Ergebnis über den ursprünglichen Link.

</details>

<p align="center"><img src="assets/agent.gif" alt="CLI-Beispiel mit Platzhaltern und gekürzten Ausgaben. Kommentar lesen, Quelle exportieren, Version beim Aktualisieren prüfen und die neue Version per MCP mit dem Kommentar verknüpfen." width="820"></p>

[CLI-Referenz](../cli/README.md) · [MCP-Werkzeuge](MCP.md)

## Unterstützte Inhalte

Erzeugen Sie vor dem Hochladen statische Dateien. Der Server baut keine Projekte und führt kein Anwendungsbackend aus. Die Vorschau läuft in einem isolierten iframe ohne Ihre Sitzung. Externe APIs benötigen eine Freigabe. [Laufzeitgrenzen](../src/content/publish-skill.md)

| Upload | Was sich öffnet |
| --- | --- |
| Ein HTML-Dokument | Eine Seite in einer Sandbox. Sie können Text direkt auf der Seite oder den Quellcode bearbeiten und eine neue Version speichern. |
| Ein Ordner wie `dist/` oder ein ZIP-, RAR-, 7z-, TAR-, TAR.GZ- oder TGZ-Archiv | `index.html` oder `index.htm` im Stammverzeichnis öffnet sich als Startseite. Fehlt sie, erscheint das Dateiverzeichnis, das Sie auch über **View files** erreichen. |
| PDF | Sie können blättern und Folien zeigen. Suche und Textauszug erfordern eine Textebene. Scans erhalten keine automatische OCR. |
| Word oder PowerPoint | Das Original steht zum Download bereit. Aktivieren Sie Gotenberg für eine eingebettete PDF-Vorschau. |

Ordner und Archive werden vollständig ersetzt. Das [Größenlimit für Archive](../SELFHOST.md#file-packages-and-the-archive-reader) beträgt standardmäßig 100 MiB nach der Komprimierung. Für den Download des Originalarchivs oder den ZIP-Export benötigen Sie die Berechtigung zum Export der Quelldateien.

<p align="center"><img src="assets/pdf-review.png" alt="Der Balken für Mai im PDF ist markiert. Die Frage dazu lautet, ob die neue Expresslinie in diesem Monat gestartet ist." width="880"></p>

**Bibliothek und Explore.** Nur drei der fünf Beispiele sind öffentlich gelistet. Die private PDF-Datei und der nur per Link zugängliche Bericht bleiben in der Bibliothek.

<p align="center"><img src="assets/library.gif" alt="Die private PDF-Datei herausfiltern, von der Liste zum Raster wechseln und die drei gelisteten Seiten unter Explore ansehen." width="880"></p>

Beide Ansichten unterstützen die Titelsuche. In der Bibliothek können Sie Ordner anlegen und Freigaben gesammelt ändern. Per API, CLI oder MCP durchsuchen Sie indizierte Texte, für die Sie Leserechte haben.

## Für ein Team einrichten

1. Richten Sie HTTPS ein und setzen Sie `ARTIFACT_PUBLIC_URL` in [`.env`](../.env.example). Wählen Sie vor der Freigabe `ARTIFACT_CREATE_POLICY=login` mit OIDC für Benutzerkonten oder `token` für Automatisierung. Prüfen Sie die Konfiguration mit `make doctor`.
2. Beginnen Sie mit [einem Host](../SELFHOST.md), PostgreSQL und lokalen Dateien. Für die Office-Vorschau setzen Sie `ARTIFACT_WITH_GOTENBERG=on`. Legen Sie Kontingente fest und testen Sie die Sicherungen vor der Freigabe.
3. Verwenden Sie für [mehrere Replikate](../DEPLOY.md) eine externe PostgreSQL-Datenbank und gemeinsamen S3-kompatiblen Speicher. Für AWS gibt es eine [Anleitung zu S3 und RDS mit IAM](../SELFHOST.md#run-on-aws-with-iam-identities).

[Zugriffsrechte](RBAC.md) · [Architektur](../ARCHITECTURE.md) · [Sicherheit und Meldung von Problemen](../SECURITY.md)

## Aktueller Stand und Ausblick

Diese Anleitung folgt `main`. Sie können Versionen nach Nummer suchen und direkt auf einer Diskussionskarte antworten. Für Ihre Version gilt das [Änderungsprotokoll](../CHANGELOG.md).

Der direkte Vergleich zweier Versionen und die Volltextsuche im Browser sind Vorschläge auf der [Roadmap](../ROADMAP.md).

<p align="center">
  <a href="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml"><img src="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="#lizenz"><img src="https://img.shields.io/badge/license-Apache--2.0%20OR%20MIT-blue.svg" alt="Lizenz: Apache-2.0 OR MIT"></a>
  <a href="../.nvmrc"><img src="https://img.shields.io/badge/node-%E2%89%A5%2024-brightgreen.svg" alt="Node 24"></a>
  <a href="../ROADMAP.md"><img src="https://img.shields.io/badge/roadmap-what's%20next-8a5a2b.svg" alt="Roadmap"></a>
  <a href="https://www.npmjs.com/package/@artifact-site/cli"><img src="https://img.shields.io/npm/v/@artifact-site/cli" alt="npm"></a>
  <a href="https://github.com/lexmount/artifact-site/releases/latest"><img src="https://img.shields.io/github/v/release/lexmount/artifact-site" alt="GitHub Release"></a>
</p>

## Mitwirken

Lesen Sie die [Anleitung für Entwicklung und Tests](../CONTRIBUTING.md). Hier können Sie [Fehler melden](https://github.com/lexmount/artifact-site/issues) oder [Arbeitsabläufe diskutieren](https://github.com/lexmount/artifact-site/discussions).

## Lizenz

Lizenziert nach Ihrer Wahl unter

- Apache License, Version 2.0 ([LICENSE-APACHE](../LICENSE-APACHE))
- MIT-Lizenz ([LICENSE-MIT](../LICENSE-MIT))

Sofern Sie nicht ausdrücklich etwas anderes erklären, wird jeder Beitrag, den Sie absichtlich zur Aufnahme in dieses Projekt einreichen, wie oben doppelt lizenziert, ohne zusätzliche Bedingungen.

© 2025–2026 LexMount. Komponenten von Drittanbietern sind in [NOTICE](../NOTICE) aufgeführt.
