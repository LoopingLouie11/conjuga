# Conjuga – Spanische Verben (PWA)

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

## Server auf dem Raspberry Pi
Gedacht für Raspberry Pi OS **Lite** (ohne Desktop) – auch auf Pi 1 / Zero (ARMv6, 256 MB).
Python 3 ist dort vorinstalliert; für HTTPS kommt [Caddy](https://caddyserver.com) dazu (~30 MB RAM).

**1. App installieren**
```sh
sudo apt update && sudo apt install -y git caddy
sudo git clone https://github.com/LoopingLouie11/conjuga.git /opt/conjuga
sudo useradd --system --no-create-home conjuga
sudo cp /opt/conjuga/deploy/conjuga.service /etc/systemd/system/
sudo systemctl enable --now conjuga
```

**2. Von außen per HTTPS erreichbar machen** (nötig für iPhone-App und Offline-Modus)
1. Kostenlose Adresse anlegen, z. B. bei [DuckDNS](https://www.duckdns.org) (`meinname.duckdns.org` → deine IP).
2. Im Router die Ports **80 und 443** auf den Pi weiterleiten.
3. Adresse in `deploy/Caddyfile` eintragen, dann:
   ```sh
   sudo cp /opt/conjuga/deploy/Caddyfile /etc/caddy/Caddyfile && sudo systemctl reload caddy
   ```
   Caddy holt das Zertifikat automatisch und erneuert es.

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
cd /opt/conjuga && sudo git pull && sudo systemctl restart conjuga
```
Bei Änderungen an der App in `sw.js` die `VERSION` erhöhen, damit Geräte die neuen Dateien laden.

**5. Sicherung**: Alle Benutzerdaten liegen in `/var/lib/conjuga` – diesen Ordner regelmäßig kopieren, z. B.
`sudo tar czf ~/conjuga-$(date +%F).tgz -C /var/lib conjuga`.

### Umzug von der GitHub-Pages-Version
Die neue Adresse hat einen eigenen Speicher. Daher: in der alten App unter „Statistik“ → **Exportieren**,
in der neuen App anmelden → **Importieren**. Der Lernstand wird zusammengeführt und auf den Server übertragen.

## Verben hinzufügen
In `js/verbs.js` eintragen. Regelmäßige Verben brauchen nur `en` (englische Bedeutung); Rechtschreibänderungen
(buscar → busqué, coger → cojo, conocer → conozco, construir → construyo, leer → leyó) erkennt die Engine selbst.
Für Unregelmäßigkeiten siehe die Kommentar-Legende oben in der Datei.
