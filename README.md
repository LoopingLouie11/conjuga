# Conjuga – Spanische Verben (PWA)

Konjugationstrainer für Spanisch. Läuft offline und lässt sich auf dem iPhone wie eine App installieren.

## Funktionen
- **Üben**: Einzelform oder ganze Tabelle abfragen; Zeiten, Personen und Verbauswahl einstellbar;
  Akzente streng oder tolerant; Akzenttasten (á é í ó ú ñ ü); Fehler werden gezielt wiederholt.
- **Verben**: ~270 Verben mit deutscher Bedeutung, Suche (spanisch/deutsch), Favoriten,
  vollständige Konjugationstabellen (unregelmäßige Formen rot markiert). Unbekannte Infinitive
  werden nach den Regeln konjugiert.
- **Statistik**: Trefferquote pro Zeitform, häufigste Fehler.
- 14 Zeitformen: Indicativo (Presente, Indefinido, Imperfecto, Perfecto, Pluscuamperfecto, Futuro I/II,
  Condicional I/II), Subjuntivo (Presente, Imperfecto, Perfecto), Imperativo (bejaht/verneint).

## Vokabeln
- ~1.770 Wörter (A1–B1) mit Beispielsätzen, Genus, Niveau, 25 Themen und 107 Kategorien, ~530 mit Emoji-Icon.
- Quelldaten: `data/vocab/*.json` (Deutsch), `data/vocab-en/*.json` (Englisch), `data/vocab-icons/`, `data/vocab-cats/`.
- Nach Änderungen: `node tools/build-vocab.mjs` → erzeugt `js/vocab-data.js` (prüft Format, entfernt Duplikate).
- **Das Feld `id` eines Worts nie ändern** – daran hängt der Lernfortschritt. Neue Wörter bekommen beim Build automatisch eine id.

## Sprache
Oberfläche Deutsch/Englisch (`js/i18n.js`), umschaltbar im Tab „Statistik“.

## Lokal starten
```sh
python3 -m http.server 8000
# → http://localhost:8000
```

## Tests
```sh
node test/conjugate.test.js
```

## Aufs iPhone bringen
Offline-Modus und „Zum Home-Bildschirm“ als echte App brauchen **HTTPS**. Am einfachsten:
1. Ordner auf GitHub Pages, Netlify oder Cloudflare Pages hochladen (reine statische Dateien, kein Build).
2. URL in **Safari** öffnen → Teilen-Symbol → **Zum Home-Bildschirm**.

## Updates veröffentlichen
Nach Änderungen in `sw.js` die `VERSION` erhöhen (z. B. `conjuga-v2`), damit das iPhone neue Dateien lädt.
Die App aktualisiert sich dann beim nächsten bzw. übernächsten Öffnen.

## Verben hinzufügen
In `js/verbs.js` eintragen. Regelmäßige Verben brauchen nur `de`; Rechtschreibänderungen
(buscar → busqué, coger → cojo, conocer → conozco, construir → construyo, leer → leyó) erkennt die Engine selbst.
Für Unregelmäßigkeiten siehe die Kommentar-Legende oben in der Datei.
