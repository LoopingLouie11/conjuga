# él ías – Sprachtrainer (PWA)

*Name: „él“ (er) + „-ías“ (Konjugationsendung, wie in comías). Intern heißt das Projekt weiterhin „conjuga“ (Speicherschlüssel, Server, Repo).*

Die Oberfläche ist ausschließlich Englisch; alle Kurse (es, pt, fr, it) richten sich an Englisch-Sprechende (deutsche Oberfläche: siehe `archive/german-ui/`).

Konjugationstrainer für Spanisch. Läuft offline, lässt sich auf dem iPhone wie eine App installieren
und speichert den Lernstand auf einem eigenen kleinen Server (z. B. Raspberry Pi).

## Funktionen
- **Üben**: Einzelform oder ganze Tabelle abfragen; Zeiten, Personen und Verbauswahl einstellbar;
  Akzente streng oder tolerant; Akzenttasten (á é í ó ú ñ ü); Fehler werden gezielt wiederholt.
- **Verben**: ~270 Verben mit englischer Bedeutung, Suche (spanisch/englisch), Favoriten,
  vollständige Konjugationstabellen (unregelmäßige Formen rot markiert). Unbekannte Infinitive
  werden nach den Regeln konjugiert.
- **Statistik**: Trefferquote pro Zeitform, häufigste Fehler.
- 14 Zeitformen: Indicativo (Presente, Indefinido, Imperfecto, Perfecto, Pluscuamperfecto, Futuro I/II,
  Condicional I/II), Subjuntivo (Presente, Imperfecto, Perfecto), Imperativo (bejaht/verneint).

## Gemeinsam lernen & Übungen
- **Freunde**: Wochen-Rangliste über alle Sprachen, „heute geübt“-Zeile im Tab „Üben“, Profilbild und Anzeigename
  (Tab „Statistik“; alle Nutzer des Servers sind für alle sichtbar).
- **Lückensätze**: Verbform im Beispielsatz ergänzen · **Hören**: Wort oder Satz anhören und aufschreiben.
- **Fehleranalyse** (Tab „Statistik“): Schwachstellen nach Zeitform, Person, Sonderfall und Verb, mit „Üben ›“.
- **Zusatzpakete** (Vokabeln → Kategorien): 16 Pakete à 40 Wörter/Sätze je Sprache (Themen, Redewendungen,
  Reisesätze, Restaurant, Einkaufen, Smalltalk, Notfälle, Alltag, Umgangssprache), nach Belieben hinzufügbar.
- **Lektionen** (eigener Tab): 25 Grammatik-Lektionen je Sprache (A1–B2) mit Erklärung und Übungen; abgeschlossen ab 80 %.
  Abgeschlossene Lektionen kommen als kurze Auffrischung (5 Übungen) nach 7 → 21 → 60 → 150 → 365 Tagen wieder.
  Inhalte in `js/lessons/<kurs>.json` (Format: [docs/lessons.md](docs/lessons.md), Prüfen: `node tools/check-lessons.mjs`).
  Quellen in `data/packs/<kurs>/`, Paketliste `data/packs/packs.json` → `node tools/build-packs.mjs`.

## Lernen, Duelle & Motivation
- Tab **„Lernen“**: Lektionen · **Lesen** (16 Texte je Sprache, Wörter antippen → Übersetzung, „+ zu meinen Wörtern“,
  Verständnisfragen) · **Dialoge** (12 Alltagsszenen im Chat-Stil) · **Sprechen** (Aussprache per Spracherkennung).
  Inhalte: `js/reading/<kurs>.json`, `js/dialogues/<kurs>.json` (Format: [docs/reading-dialogues.md](docs/reading-dialogues.md),
  Prüfen: `node tools/check-content.mjs`).
- **Duelle** ⚔️: Freund in der Rangliste herausfordern – beide bekommen dieselben 10 Fragen (Server: `<data>/duels.json`).
- **Abzeichen** im Profil (Serie, Antworten, Wörter, Lektionen, Duelle …), sichtbar für Freunde.
- **Wochenrückblick** und **„Heute“**-Karte (fällige Verbformen, Vokabeln, Auffrischungen) im Tab „Üben“.

## Kalender, Gruppenziel, Race, Fehler, Wort des Tages
- **Lernkalender** (Profil › Overview, `js/heatmap.js`): Heatmap der letzten 20 Wochen, 5 Stufen relativ zum Tagesziel, Tippen zeigt den Tag.
- **Gruppenziel** (Profil › Friends + Chip 🤝 im Tab Üben, `js/groupgoal.js`): Wochensumme aller Nutzer (Mo–So, alle Kurse) gegen 500 × Nutzer, rein clientseitig aus `/api/friends`.
- **Race** (`js/race.js`, Menü „More“ im Tab Üben): 60 s Verbformen tippen; Bestwert `stats.race`, in der Rangliste als ⏱ (`summary.raceBest`). Kein Eingang in die Wiederholungsplanung.
- **Mistakes** (`js/mistakes.js`): Mix aus falschen Verbformen und Vokabeln; 2× richtig in Folge → erledigt (`stats.mistakesCleared`).
- **Wort des Tages** (`js/wotd.js`, Chip 📖): pro Datum/Kurs per Hash gleich für alle; Karte mit Beispiel, 🔊, „+ Add to my words“.

## Design
6 Farbthemen (Terracotta, Ocean, Forest, Lavender, Mono, Sunset), jeweils hell/dunkel, plus System/Hell/Dunkel –
in Profile › Settings › Appearance (pro Gerät gespeichert). Paletten: `css/themes.css`, Umschaltung: `js/theme.js`.

## Vokabeln
- ~1.770 Wörter (A1–B1) mit Beispielsätzen, Genus, Niveau, 25 Themen und 107 Kategorien, ~530 mit Emoji-Icon.
- Quelldaten: `data/vocab/*.json` (Deutsch, nur noch Build-Quelle), `data/vocab-en/*.json` (Englisch, wird ausgeliefert), `data/vocab-icons/`, `data/vocab-cats/`.
- Nach Änderungen: `node tools/build-vocab.mjs` → erzeugt `js/vocab-data.js` nur mit englischen Feldern (`en`/`exEn`/`noteEn`; fehlt Englisch, wird auf Deutsch zurückgefallen), prüft Format, entfernt Duplikate.
- **Das Feld `id` eines Worts nie ändern** – daran hängt der Lernfortschritt. Neue Wörter bekommen beim Build automatisch eine id.

## Sprachen (Kurse)
Die App gibt es für **Spanisch**, **Portugiesisch (Brasilien)**, **Französisch** und **Italienisch** – umschaltbar
im Tab „Statistik“ unter „Ich lerne“ oder per Link `…/?course=pt` (`es`, `pt`, `fr`, `it`).
Jeder Kurs hat seinen eigenen Lernstand (lokal und auf dem Server).
- **Oberfläche und Inhalte sind ausschließlich Englisch** – alle Kurse richten sich an Englisch-Sprechende (`js/i18n.js`, immer `en`).
  Die frühere deutsche Oberfläche ist in [`archive/german-ui/`](archive/german-ui/README.md) archiviert und nicht mehr Teil der App.
- Spanisch: Sprachpaket `js/verbs.js`, `js/conjugate.js`, `js/grammar.js` (englische Grammatiktexte), `js/vocab-data.js`; Lernstand bleibt unter `conjuga:v1`
- Portugiesisch, Französisch, Italienisch: Sprachpakete in `js/pt/`, `js/fr/`, `js/it/`,
  Vokabel-Quellen in `data/<kurs>/vocab/` → `node tools/build-vocab-course.mjs <kurs>`
- Aufbau und Schnittstelle der Sprachpakete: [docs/courses.md](docs/courses.md)

## Aufbau
- **App** (`index.html`, `css/`, `js/`): PWA, läuft offline, Lernstand zuerst lokal im Browser.
- **Server** (`server/conjuga_server.py`): liefert die App aus und speichert den Lernstand pro Benutzer
  als JSON-Datei. Nur Python-Standardbibliothek, ~15 MB RAM – passt auf einen Raspberry Pi mit 256 MB.
- Die App gleicht ihren Stand automatisch mit dem Server ab (beim Öffnen, nach Änderungen, beim Verlassen).
  Mehrere Geräte pro Benutzer werden zusammengeführt; gleichzeitiges Speichern erkennt der Server (ETag/412).
- **Anmeldung**: Jeder Benutzer bekommt einen Zugangscode (`ABCD-EFGH-JKLM-NPQR`), am einfachsten per
  Einladungslink `https://…/#code=…`. Kein Passwort, keine E-Mail, kein Ablaufdatum. Der Server speichert nur den Hash.

## Lokal starten
```sh
python3 server/conjuga_server.py adduser elias --url http://localhost:8080
python3 server/conjuga_server.py serve
# → http://localhost:8080  (Daten liegen in ./storage, nicht im Git)
```

## Tests
```sh
python3 -m unittest server/test_server.py     # im Projektordner; nur Standardbibliothek
node test/conjugate.test.js                   # Konjugations-Tests (ebenso conjugate-pt/-fr/-it)
```
Der Servertest startet den Server auf einem freien Port mit temporärem Datenordner und prüft Datei-Whitelist
(Pfad-Tricks inbegriffen), Anmeldung/Cookie, Daten (ETag/412, Kurse), Profil/Profilbild, Freunde, Admin, Duelle,
Fehlerberichte und das persönliche Manifest.

## Server auf dem Raspberry Pi
Gedacht für Raspberry Pi OS **Lite** (ohne Desktop) – auch auf Pi 1 / Zero (ARMv6, 256 MB).
Python 3 ist dort vorinstalliert; für HTTPS kommt [Caddy](https://caddyserver.com) dazu (~30 MB RAM).
**Caddy liefert die App-Dateien direkt aus `/opt/conjuga` aus** (nur `/`, `index.html`, `sw.js`, `manifest.webmanifest`,
`css/`, `js/`, `icons/`; alles andere → 404, vorkomprimiert per `precompress.py`); nur `/api/*` und das persönliche
Manifest (`manifest.webmanifest?c=…`) gehen an den Python-Server, der damit kaum Arbeit hat.

**1. App installieren**
```sh
sudo apt update && sudo apt install -y git caddy
sudo git clone https://github.com/LoopingLouie11/conjuga.git /opt/conjuga
sudo useradd --system --no-create-home conjuga
sudo cp /opt/conjuga/deploy/conjuga.service /etc/systemd/system/
sudo systemctl enable --now conjuga
sudo python3 /opt/conjuga/server/precompress.py     # .gz-Dateien für Caddy (siehe „Updates“)
```

**2. Von außen per HTTPS erreichbar machen** (nötig für iPhone-App und Offline-Modus)
1. Kostenlose Adresse anlegen, z. B. bei [DuckDNS](https://www.duckdns.org) (`meinname.duckdns.org` → deine IP).
2. Im Router die Ports **80 und 443** auf den Pi weiterleiten.
3. Adresse in `deploy/Caddyfile` eintragen, dann:
   ```sh
   sudo cp /opt/conjuga/deploy/Caddyfile /etc/caddy/Caddyfile && sudo systemctl reload caddy
   ```
   Caddy holt das Zertifikat automatisch und erneuert es. Statt die Adresse in der Datei zu ändern, kann man auch
   die Umgebungsvariable `CONJUGA_HOST` setzen (`sudo systemctl edit caddy` → `[Service]` `Environment=CONJUGA_HOST=…`);
   `CONJUGA_ROOT` ändert den App-Ordner (Standard `/opt/conjuga`). Caddy muss `/opt/conjuga` lesen dürfen.

Ohne Portweiterleitung geht es auch über Cloudflare Tunnel oder Tailscale Funnel → dort auf `http://127.0.0.1:8080` zeigen.

**3. Benutzer verwalten**
```sh
alias conjuga='sudo -u conjuga python3 /opt/conjuga/server/conjuga_server.py --data /var/lib/conjuga'
conjuga adduser anna --url https://meinname.duckdns.org   # zeigt Code + Einladungslink
conjuga users                                              # Übersicht
conjuga newcode anna                                       # Code vergessen → neuer Code
conjuga deluser anna                                       # Zugang entfernen (Daten bleiben)
conjuga admin elias                                        # Admin: kann in der App (Tab „Statistik“) Freunde einladen
```
Als Admin geht das Einladen auch direkt in der App: Tab „Statistik“ → „Freunde einladen“ → Sprache wählen → Link teilen.
Beim ersten Öffnen führt ein kurzer Willkommensbildschirm durch Sprache, Tagesziel und „Zum Home-Bildschirm“.
Einladungslink in **Safari** öffnen → angemeldet. Danach Teilen → **Zum Home-Bildschirm**.
Man bleibt dauerhaft angemeldet: Der Code liegt im Gerät, steckt in der Start-Adresse des
Home-Bildschirm-Symbols und zusätzlich in einem 10 Jahre gültigen Server-Cookie, über das sich die App
selbst wieder anmeldet, falls ihr Speicher leer ist.
Nur falls das auf einem Gerät nicht greift: Code im Tab „Statistik“ eingeben (steht unter „Zugangscode anzeigen“).

**4. Updates**
```sh
cd /opt/conjuga && sudo git pull && sudo python3 server/precompress.py && sudo systemctl restart conjuga
```
`precompress.py` schreibt neben große css/js/json/html-Dateien (≥ 1 KB) `.gz` (und `.br`, falls das Python-Modul
`brotli` installiert ist); unveränderte Dateien werden übersprungen, `--clean` löscht alle wieder. **Nach jedem `git pull`
ausführen** – sonst liefert Caddy veraltete `.gz`-Dateien aus. Die `.gz`/`.br`-Dateien sind in `.gitignore`.
Caching: Caddy sendet überall `Cache-Control: no-cache` (ETag/Last-Modified → billige 304); das Offline-Caching übernimmt der
Service Worker, `sw.js` muss immer frisch sein – daher kein `max-age`.
Bei Änderungen an der App in `sw.js` die `VERSION` erhöhen, damit Geräte die neuen Dateien laden.
Für sichtbare Neuerungen zusätzlich einen Eintrag in `js/whatsnew.js` anlegen – Nutzer sehen ihn einmal nach dem Update.
Der Admin-Bereich (Profil › Freunde) zeigt den Server-Status: letztes Backup, SD-Karte, Arbeitsspeicher, Temperatur, Version.

**5. Fehlerprotokoll**: Die App meldet JavaScript-Fehler angemeldeter Nutzer an den Server (`js/errlog.js`).
Sie landen in `/var/lib/conjuga/errors.jsonl` (die letzten 500 Zeilen). Admins sehen sie in der App unter
Profile › Friends › „App errors“ (antippen = Stack, „Clear“ leert die Liste); per Shell: `tail -n 20 /var/lib/conjuga/errors.jsonl`.

**6. Sicherung** (tägliches Backup in ein **privates** GitHub-Repo): Alle Benutzerdaten liegen in `/var/lib/conjuga`.
`deploy/backup.sh` kopiert den Ordner jede Nacht (03:30, verpasste Läufe werden nach dem Start nachgeholt) nach
`/var/backups/conjuga` und pusht ihn per Git. Einrichtung einmalig:
```sh
sudo ssh-keygen -t ed25519 -N "" -f /root/.ssh/backup_ed25519      # öffentlichen Teil im Backup-Repo als
                                                                   # Deploy Key mit Schreibrecht eintragen
printf 'BACKUP_REPO=git@github.com:<name>/<repo>.git\nBACKUP_KEY=/root/.ssh/backup_ed25519\n' | sudo tee /etc/conjuga-backup.env
sudo cp /opt/conjuga/deploy/conjuga-backup.{service,timer} /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now conjuga-backup.timer
sudo systemctl start conjuga-backup && journalctl -u conjuga-backup -n 5   # sofort testen
```
Wiederherstellen: Repo klonen, `data/` nach `/var/lib/conjuga` kopieren, `sudo chown -R conjuga: /var/lib/conjuga`,
`sudo systemctl restart conjuga`. Ältere Stände über die Git-History.

### Umzug von der GitHub-Pages-Version
Die neue Adresse hat einen eigenen Speicher. Daher: in der alten App unter „Statistik“ → **Exportieren**,
in der neuen App anmelden → **Importieren**. Der Lernstand wird zusammengeführt und auf den Server übertragen.

## Verben hinzufügen
In `js/verbs.js` eintragen. Regelmäßige Verben brauchen nur `en` (englische Bedeutung); Rechtschreibänderungen
(buscar → busqué, coger → cojo, conocer → conozco, construir → construyo, leer → leyó) erkennt die Engine selbst.
Für Unregelmäßigkeiten siehe die Kommentar-Legende oben in der Datei.
