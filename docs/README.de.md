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

# Berichte veröffentlichen und direkt auf der Seite besprechen

Mit **artifact-site** teilen Sie interaktive HTML-Seiten, statische Websites und Dokumente auf Ihrem eigenen Server. Über einen Link können Leser die Seite ausprobieren und einzelne Stellen kommentieren. Sie oder Ihr KI-Agent veröffentlichen Korrekturen unter derselben URL.

[Lokal starten](#lokal-starten) · [Beispielbericht](examples/trail-club.html) · [Agenten verbinden](#einen-agenten-verbinden) · [Für Teams einrichten](#für-ein-team-einrichten) · [Roadmap](#aktueller-stand-und-ausblick)

<p align="center"><img src="assets/review.gif" alt="Mia markiert die 42 und kommentiert sie in der Seitenleiste. Derselbe Link öffnet v2 mit 43 Anmeldungen. Im ursprünglichen Thread auf v1 ist v2 vermerkt." width="880"></p>

<p align="center"><em><strong>Von 42 auf 43 Anmeldungen.</strong> Mia entdeckt eine fehlende Anmeldung im September. Der Autor veröffentlicht v2 per CLI und verknüpft sie per MCP mit <a href="assets/review-thread.png">Mias Kommentar zu v1</a>. Die Diskussion bleibt für Mias Prüfung offen.</em></p>

## Wie teilen Sie Ihre Arbeit am besten?

Für eine Offline-Kopie eignet sich ein Anhang. Für eine fertige Website reicht statisches Hosting. Mit **artifact-site** können Leser direkt auf eine problematische Stelle hinweisen und die Korrektur überprüfen.

| Aufgabe | **artifact-site** | PDF- oder ZIP-Anhang | Einfaches statisches Hosting |
| --- | --- | --- | --- |
| **Öffnen** | HTML im Browser nutzen oder PDF lesen | PDF öffnen oder ZIP entpacken | Website aufrufen |
| **Kommentieren** | Text, Bild oder Bereich im PDF markieren | Kopie kommentieren | URL und Hinweis separat senden |
| **Entwurf sichern** | Link auf eine Version mit eigener Diskussion festlegen | Originaldatei behalten | Eigene URL der Bereitstellung sichern, falls verfügbar |
| **Überarbeiten** | Unter derselben URL aktualisieren und Korrektur mit Kommentar verknüpfen | Neue Kopie senden | Erneut bereitstellen und Leser informieren |
| **Zurücksetzen** | Frühere Inhalte als neue Version wiederherstellen | Alte Kopie erneut senden | Frühere Bereitstellung laden oder neu bauen |
| **Zugriff steuern** | Zugriff und öffentliche Listung getrennt regeln, einzelne Links widerrufen | Empfänger behalten ihre Kopien | Regeln des Hosters einrichten |
| **Agenten einsetzen** | Per CLI oder MCP Kommentare lesen, Quellen exportieren und beim Aktualisieren die Version prüfen | Dateien und Hinweise übergeben | Werkzeuge für Bereitstellung und Feedback verbinden |

## Lokal starten

Sie benötigen Git, Make, Bash, Docker ab Version 24 und Docker Compose ab Version 2.24. Unter Windows führen Sie die Befehle in WSL2 mit Docker-Desktop-Integration aus. Die folgenden Schritte klonen das Repository, erstellen ein Image mit Node und starten eine lokale PostgreSQL-Datenbank.

```bash
git clone https://github.com/lexmount/artifact-site.git
cd artifact-site
cp .env.example .env
make build up
```

Öffnen Sie **[http://127.0.0.1:4300](http://127.0.0.1:4300)**. Ziehen Sie den [Bericht des Wandervereins](examples/trail-club.html) aus dem geklonten Repository ins Fenster und bestätigen Sie den Upload. Die HTML-Datei enthält fiktive Beispieldaten.

**Ohne Anmeldung ausprobieren.** Ändern Sie im HTML den Septemberwert und den Balken von 18 auf 19 und die Summe von 42 auf 43. Laden Sie im selben Browser eine neue Version derselben Seite hoch. Öffnen Sie den ursprünglichen Link und wechseln Sie im Versionsmenü zurück zu v1. Für Kommentare müssen sich auch die Personen anmelden, die die Datei hochgeladen haben.

Mit der Beispielkonfiguration ist der Dienst nur auf diesem Rechner erreichbar. Wer ihn erreicht, darf veröffentlichen. Neue Sites sind standardmäßig privat. Regeln Sie den Zugriff, bevor Sie andere einladen. `make down` stoppt die Dienste und erhält die Daten. [Unterstützte Browser](../CONTRIBUTING.md#browser-support) · Chrome 133+ / Safari 17.4+

## Unterstützte Inhalte

| Upload | Was sich öffnet |
| --- | --- |
| Ein HTML-Dokument | Eine Seite in einer Sandbox. Sie können Text direkt auf der Seite oder den Quellcode bearbeiten und eine neue Version speichern. |
| Ein Ordner wie `dist/` oder ein Archiv im Format ZIP, RAR, 7z, TAR, TAR.GZ oder TGZ | Eine `index.html` oder `index.htm` im Hauptordner öffnet sich automatisch, auch wenn das gesamte Paket in einem äußeren Ordner liegt. Sonst erscheint die Dateiliste. Von der Startseite gelangen Sie über **View files** zur Liste. |
| PDF | Sie können blättern und Folien zeigen. Suche und Textauszug erfordern eine Textebene. Scans erhalten keine automatische OCR. |
| Word oder PowerPoint | Das Original steht zum Download bereit. Aktivieren Sie Gotenberg für eine eingebettete PDF-Vorschau. |

<p align="center"><img src="assets/pdf-review.png" alt="Der Balken für Mai im PDF ist markiert. Die Frage dazu lautet, ob die neue Expresslinie in diesem Monat gestartet ist." width="880"></p>

Erstellen Sie vor dem Upload statische Dateien aus Ihren Webprojekten. Der Server führt weder Projekt-Builds noch Anwendungs-Backends aus. Die Vorschau läuft in einem isolierten iframe ohne Zugriff auf die Anmeldesitzung der Plattform. Externe APIs müssen ausdrücklich zugelassen werden. Weitere Informationen finden Sie im [Leitfaden zur Laufzeitumgebung](../src/content/publish-skill.md).

Ordner und Archive werden vollständig ersetzt. Das [Größenlimit für Archive](../SELFHOST.md#file-packages-and-the-archive-reader) beträgt standardmäßig 100 MiB nach der Komprimierung. Für den Download des Originalarchivs oder den ZIP-Export benötigen Sie die Berechtigung zum Export der Quelldateien.

## Eine Version prüfen und die nächste veröffentlichen

**Teilen ohne öffentlichen Eintrag.** Prüfen Sie unter **Sharing**, wer den Bericht öffnen darf, bevor Sie den Link kopieren. Im Beispiel erhält der Leser Zugriff. Der Bericht erscheint weiterhin nicht unter **Explore**.

<p align="center"><img src="assets/demo.gif" alt="Die private Seite bleibt gesperrt, bis der Autor den Zugriff per Link erlaubt. Sie erscheint weiterhin nicht im öffentlichen Verzeichnis." width="880"></p>

**Gemeinsam ausprobieren.** Melden Sie sich auf einem Server mit eingerichteter Anmeldung an und laden Sie den ursprünglichen Bericht hoch. Geben Sie einer zweiten angemeldeten Person das Recht, Kommentare zu schreiben. Sie markiert **42**, wählt **Add comment** und schreibt in die Seitenleiste. Lesen Sie den Hinweis, bevor Sie v2 hochladen.

Solange sich die Zahlen im Quartalsbericht ändern, wählen Sie den Link danach aus, welche Fassung die Empfänger sehen sollen.

| Ziel | Vorgehen |
| --- | --- |
| Immer den neuesten Stand öffnen | Teilen Sie den Hauptlink `/s/SLUG`. Unter **Sharing** erlaubt **Anyone** den Zugriff per Link (`unlisted`). **List in Discover** zeigt die Site auch im öffentlichen Verzeichnis (`public`). |
| Genau den verschickten Entwurf prüfen | Erstellen Sie einen separaten Kommentarlink für diese Version. Jeder separate Link hat eine eigene Diskussion. Widerrufen Sie ihn gesondert, auch wenn Sie den Hauptlink auf privat stellen. |
| Die freigegebene Fassung während weiterer Änderungen finden | Kennzeichnen Sie die Fassung als [offizielle Version](OFFICIAL-VERSIONS.md). Die neueste Version, feste Links und Zugriffsrechte bleiben unverändert. |
| Eine Änderung zurücknehmen | Stellen Sie den früheren Inhalt über den Versionsverlauf wieder her. Er wird zur neuen aktuellen Version. |

Wer kommentieren darf, kann Text auswählen, auf eine Stelle in einem Bild zeigen oder einen Bereich auf einer PDF-Seite markieren. Antworten, Erwähnungen und Benachrichtigungen im Posteingang helfen, die Diskussion zu verfolgen. [Kommentare](COMMENTS.md) behalten den Bezug zur ursprünglichen Version und Position.

**Fünf Einträge in der Bibliothek, drei unter Explore.** Filtern Sie in **My artifacts** über **Filter and sort** nach der privaten PDF-Datei. Entfernen Sie den Filter und wechseln Sie zur Rasteransicht. Unter **Explore** erscheinen nur die drei öffentlich gelisteten Seiten. Auch der nur per Link geteilte Bericht fehlt dort.

Beide Ansichten bieten eine Titelsuche. In der Bibliothek können Sie Ihre Arbeit in Ordnern organisieren und die Freigabe mehrerer Einträge auf einmal ändern.

<p align="center"><img src="assets/library.gif" alt="Die private PDF-Datei herausfiltern, von der Liste zum Raster wechseln und die drei gelisteten Seiten unter Explore ansehen." width="880"></p>

API, CLI und MCP durchsuchen indizierte Texte im Rahmen Ihrer Leserechte. Ein Kommentarlink allein gewährt weder Zugriff auf den Quellcode noch Bearbeitungsrechte.

## Einen Agenten verbinden

Verwenden Sie Ihren eigenen Agenten und eine Serveradresse, die er erreichen kann. Über `127.0.0.1` erreicht ein entfernter Agent Ihren Rechner nicht.

- **Anleitung oder Skill** — Öffnen Sie `/for-agents` auf Ihrem Server. Der Agent kann `/for-agents.md` direkt lesen oder den [Agenten-Skill](AGENT-SKILLS.md) installieren.
- **MCP** — Ersetzen Sie in `https://reports.example.org/mcp` den Hostnamen. Remote-Clients können OAuth oder ein persönliches Token verwenden. Kompatible Clients unterstützen die optionale [eingebettete Vorschau](MCP.md#inline-previews). Die CLI bietet auch eine [lokale Weiterleitung über stdio](MCP.md#local-mcp-stdio).
- **CLI** — Das Beispiel benötigt Node ab Version 24 und die Adresse eines Servers mit OIDC-Anmeldung.

Geben Sie einem MCP-Agenten mit Lesezugriff auf Diskussion und Quellcode sowie Bearbeitungsrechten den Hauptlink und diesen Auftrag.

> Prüfe den Kommentar zu September und vergleiche die kommentierte Version mit der aktuellen. Falls inzwischen eine neue Version vorliegt, halte an und zeige mir die Unterschiede. Sonst korrigiere Diagramm und Summe, veröffentliche unter derselben URL und verknüpfe die neue Version mit dem Thread. Lass ihn zur Prüfung offen.

Ihr Agent kann die Rückmeldung lesen und die Korrektur mit `artifact_site_comment_result` verknüpfen. Dabei wird weder eine Antwort veröffentlicht noch der Thread geschlossen. Antworten schreiben Sie im Browser.

**Arbeiten Sie lieber mit der CLI?** Führen Sie die Befehle im Hauptordner des Repositorys aus. Überspringen Sie die Veröffentlichung bei einem vorhandenen Bericht. Teilen Sie einen neuen Bericht und warten Sie vor der Abfrage auf Kommentare.

```bash
npm install -g @artifact-site/cli
artifact-site login --base https://reports.example.org
artifact-site publish docs/examples/trail-club.html
```

CLI und MCP veröffentlichen standardmäßig privat. Damit alle mit dem Hauptlink die Site sehen können, verwenden Sie `artifact-site visibility SLUG unlisted` oder setzen Sie die Sichtbarkeit über `artifact_site_set_visibility` auf `unlisted`.

Ersetzen Sie `SLUG` durch die Kennung der Site und `THREAD` durch die ID einer Diskussion aus der Liste. Der erste Befehl zeigt standardmäßig offene Diskussionen zur aktuellen Version an. Wer die Site verwaltet, kann mit `--aggregate --all-versions` beim Listenbefehl auch Rückmeldungen zu festen Links und älteren Versionen abrufen.

```bash
artifact-site comments list SLUG --status open --json
artifact-site comments context SLUG THREAD --json
artifact-site export SLUG --out source.zip --json
```

Prüfen Sie zuerst, welche Fassung die kommentierende Person gesehen hat. Entpacken Sie den neuesten Export in `revised/` und nehmen Sie die Änderungen vor. Setzen Sie für `BASELINE` die `versionId` aus dem Export ein.

```bash
artifact-site update SLUG revised/ --expected-version BASELINE
```

<p align="center"><img src="assets/agent.gif" alt="CLI-Beispiel mit Platzhaltern und gekürzten Ausgaben. Kommentar lesen, Quelle exportieren, Version beim Aktualisieren prüfen und die neue Version per MCP mit dem Kommentar verknüpfen." width="820"></p>

Falls inzwischen jemand eine neue Version veröffentlicht hat, rufen Sie diese ab und führen Sie die Änderungen zusammen. Prüfen Sie das Ergebnis über den Hauptlink. [CLI-Referenz](../cli/README.md) · [MCP-Werkzeuge](MCP.md)

## Für ein Team einrichten

1. Legen Sie `ARTIFACT_PUBLIC_URL` und die Veröffentlichungsrichtlinie in [`.env`](../.env.example) fest und richten Sie HTTPS ein. Wählen Sie `login` mit OIDC für Konten oder `token` für automatisierte Abläufe. Prüfen Sie die Konfiguration mit `make doctor`.
2. Beginnen Sie mit [einem Host](../SELFHOST.md), PostgreSQL und lokalen Dateien. Für die Office-Vorschau setzen Sie `ARTIFACT_WITH_GOTENBERG=on`. Legen Sie Kontingente fest und testen Sie die Sicherungen vor der Freigabe.
3. Verwenden Sie für [mehrere Replikate](../DEPLOY.md) eine externe PostgreSQL-Datenbank und gemeinsamen S3-kompatiblen Speicher. Für AWS gibt es eine [Anleitung zu S3 und RDS mit IAM](../SELFHOST.md#run-on-aws-with-iam-identities).

[Zugriffsrechte](RBAC.md) · [Architektur](../ARCHITECTURE.md) · [Sicherheit und Meldung von Problemen](../SECURITY.md)

<p align="center">
  <a href="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml"><img src="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="#lizenz"><img src="https://img.shields.io/badge/license-Apache--2.0%20OR%20MIT-blue.svg" alt="Lizenz: Apache-2.0 OR MIT"></a>
  <a href="../.nvmrc"><img src="https://img.shields.io/badge/node-%E2%89%A5%2024-brightgreen.svg" alt="Node 24"></a>
  <a href="../ROADMAP.md"><img src="https://img.shields.io/badge/roadmap-what's%20next-8a5a2b.svg" alt="Roadmap"></a>
  <a href="https://www.npmjs.com/package/@artifact-site/cli"><img src="https://img.shields.io/npm/v/@artifact-site/cli" alt="npm"></a>
  <a href="https://github.com/lexmount/artifact-site/releases/latest"><img src="https://img.shields.io/github/v/release/lexmount/artifact-site" alt="GitHub Release"></a>
</p>

## Aktueller Stand und Ausblick

Diese Anleitung folgt `main`. Wählen Sie auf der [Startseite](assets/home.png) **Upload your work** oder **Copy prompt for agent**. In der Vorschau können Sie nach Versionsnummer suchen und direkt auf einer Diskussionskarte antworten. Prüfen Sie Ihre installierte Version im [Änderungsprotokoll](../CHANGELOG.md).

Die [Roadmap](../ROADMAP.md) nennt Vorschläge wie den direkten Vergleich zweier Versionen und die Volltextsuche im Browser. Die Beispiele hier verwenden nur verfügbare Funktionen.

## Mitwirken

Lesen Sie die [Anleitung für Entwicklung und Tests](../CONTRIBUTING.md). Hier können Sie [Fehler melden](https://github.com/lexmount/artifact-site/issues) oder [Arbeitsabläufe diskutieren](https://github.com/lexmount/artifact-site/discussions).

## Lizenz

Lizenziert nach Ihrer Wahl unter

- Apache License, Version 2.0 ([LICENSE-APACHE](../LICENSE-APACHE))
- MIT-Lizenz ([LICENSE-MIT](../LICENSE-MIT))

Sofern Sie nicht ausdrücklich etwas anderes erklären, wird jeder Beitrag, den Sie absichtlich zur Aufnahme in dieses Projekt einreichen, wie oben doppelt lizenziert, ohne zusätzliche Bedingungen.

© 2025–2026 LexMount. Komponenten von Drittanbietern sind in [NOTICE](../NOTICE) aufgeführt.
