# Sprachkurse (Spanisch, Portugiesisch, Französisch, Italienisch, Englisch)

Die App besteht aus einem gemeinsamen Kern (`js/core/`, `js/app.js` und Ansichts-Module, `js/vocab.js`, `js/sync.js`, `js/i18n.js`) und einem
**Sprachpaket pro Kurs**. Beim Start wird nur das Paket des gewählten Kurses geladen (`js/course.js`).

| Kurs | Paket | Oberfläche | Vorlesestimme |
|---|---|---|---|
| `es` Spanisch | `js/verbs.js`, `js/conjugate.js`, `js/grammar.js`, `js/vocab-data.js` | nur Englisch | es-ES |
| `pt` Portugiesisch (Brasilien) | `js/pt/…` | nur Englisch | pt-BR |
| `fr` Französisch | `js/fr/…` | nur Englisch | fr-FR |
| `it` Italienisch | `js/it/…` | nur Englisch | it-IT |
| `en` Englisch (für Spanischsprachige) | `js/en/…` | **Spanisch** (`ui: 'es'`) | en-US |

**Kurs `en`:** Felder `en` in verbs/vocab/packs enthalten die **spanische** Bedeutung; Lektionen, Lesetexte und Dialoge
nutzen den Übersetzungsschlüssel `"es"` (gelesen über `I18N.tx`). Oberflächentexte: `DICT.es` in `js/i18n.js` bzw.
spanische Blöcke in den Modulen; Kategorienamen: `data/vocab-cats/es.json`.

Jedes neue Paket besteht aus vier Dateien in `js/<kurs>/`:
`verbs.js`, `conjugate.js`, `grammar.js`, `vocab-data.js` (erzeugt). Texte darin sind **Englisch**.
Alle Dateien: reines ES2019-JavaScript ohne Abhängigkeiten, Muster wie in den spanischen Dateien:
```js
(function (root) { 'use strict'; …; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X = api; })(typeof self !== 'undefined' ? self : this);
```

## Aufbau der App-Skripte
Reine Skripte ohne Bundler (IIFE je Datei), Reihenfolge per `<script>` in `index.html` (und `ASSETS` in `sw.js`).
Gemeinsame Hilfen und Funktionen hängen in `window.AppCore`; die öffentliche Schnittstelle für alle anderen Module ist `window.App`.

| Datei | Inhalt |
|---|---|
| `js/core/util.js` | `$`, `esc`, `t`, Verb-Cache (`conj`, `ALL_VERBS`), Zeit-/Wiederholungshilfen, `chip`/`segmented` |
| `js/core/state.js` | Lernstand laden/speichern (`conjuga:v1` …), `save()`, `allStats()` (Geräte zusammenführen) |
| `js/core/sync-glue.js` | `buildDoc`/`applyDoc`/`syncNow`, Konto-Karte, Export/Import |
| `js/practice.js` | Üben: Fragenauswahl (Wiederholen/Frei), Prüfen, Bewerten, Tagesziel-Anzeige |
| `js/settings.js` | Einstellungs-Blatt |
| `js/verbs-view.js` | Verbliste, Verb-Detail, Grammatik-Ansichten |
| `js/stats-view.js` | Profil-Tab: Übersicht, Fehleranalyse, Einstellungen |
| `js/motiv.js` | Leiste „Today · Duel · Recap · Friends“ im Tab Üben |
| `js/heatmap.js`, `js/groupgoal.js`, `js/wotd.js`, `js/race.js`, `js/mistakes.js` | Lernkalender, Gruppenziel, Wort des Tages, Übungsarten Race/Mistakes (über `Exercises.register`) |
| `js/riddle.js`, `js/pet.js`, `css/fun.css` | Geheimwort des Tages (Chip 🕵️ im Tab Üben; Ergebnis in `stats.riddle`, `summary.riddle/riddleWeek`) und Lern-Haustier (Server-Profil `pet {kind,name}`; Karte in Profil › Overview, Mini-Tier in der Rangliste) |
| `js/app.js` | Tabs/Navigation, `window.App`, Start |
| `js/whatsnew.js` | „Was ist neu?“ nach Updates – neue Einträge oben in `NEWS` mit höherer `id` (Texte `en`/`es`, optional `courses`) |

## 1. `js/<kurs>/verbs.js` → `window.VERBS`
Objekt `{ infinitiv: { en: 'to speak', …Grammatik-Schlüssel } }`, ca. 250 häufigste Verben (A1–B1),
inkl. der wichtigsten reflexiven/pronominalen Verben. **Nur `en`** als Bedeutung (kein `de`; gilt für alle Kurse, auch Spanisch – die deutsche Oberfläche ist archiviert, siehe `archive/german-ui/`).
Die Grammatik-Schlüssel bestimmt die jeweilige Engine selbst (Kommentar-Legende oben in der Datei,
wie in `js/verbs.js`). Infinitiv-Schreibweise reflexiver Verben:
- pt: `levantar-se`  · fr: `se lever`, `s'appeler` · it: `alzarsi`, `mettersi`

## 2. `js/<kurs>/conjugate.js` → `window.Conj`
Muss genau diese API haben (die App nutzt nichts anderes):

```js
{
  PERSONS:        [6 Strings]  // Beschriftung der Personen, z. B. pt: ['eu','tu','ele/ela/você','nós','vós','eles/elas/vocês']
  PERSONS_SHORT:  [6 Strings]  // kurz für Chips/Tabellen, z. B. ['eu','tu','ele','nós','vós','eles']
  IMP_PERSONS:    [6 Strings|null] // Imperativ; null = Person existiert im Imperativ nicht
  SHORT_IMP:      [6 Strings|null]
  DEFAULT_PERSONS: [Indizes]   // Voreinstellung zum Üben (pt-BR z. B. [0,2,3,5])
  MODEL_VERBS: [3 Infinitive]  // regelmäßige Musterverben für die Endungstabellen (es: hablar, comer, vivir)
  TENSES: [{ id, name, short, en, mood }]  // name = Name in der Zielsprache, short = kurz für Chips,
                                    // en = kurze englische Beschreibung,
                                    // mood = Überschrift in der Zielsprache (z. B. 'Indicativo', 'Subjonctif')
                                    // Reihenfolge = Anzeigereihenfolge, nach mood gruppiert
  DEFAULT_TENSES: [3 ids]      // Voreinstellung (Präsens + 2 Vergangenheiten)
  COMPOUND: [ids]              // zusammengesetzte Zeiten (Hilfsverb + Partizip)
  IMP_TENSES: [ids]            // Imperativ-Zeiten (bejaht, verneint)
  ACCENT_KEYS: [Strings]       // Sondertasten beim Üben, z. B. fr: ['é','è','ê','à','â','ç','î','ô','û','ë','ï','œ']
  PLACEHOLDER: { reflexive: 'me / te / se …', negImp: 'não …' } // Eingabehinweise
  LOCALE: 'pt-BR'              // für Sortierung (localeCompare) und Sprachausgabe

  conjugate(inf, db, opts) → null | {
    inf, en, known: bool, reflexive: bool, irregular: bool,
    participio: String, gerundio: String,   // Partizip Perfekt, Gerundium/Participe présent
    tenses: { [tenseId]: [6 Formen | null] },  // null wo die Person nicht existiert (Imperativ)
    alternatives: { [tenseId]: [6 Arrays mit weiteren akzeptierten Formen] } // z. B. fr/it: weibliche
                                              // Partizipformen ('suis allée', 'sono andata'), Varianten
  }
  // opts.naive === true: rein regelmäßiges Grundmuster OHNE Rechtschreib- und Ausnahmeregeln
  //   (die App markiert Abweichungen davon rot). Muss für jedes Infinitiv-Muster funktionieren, mit db = {}.
  isInfinitive(s) → bool        // erkennt auch unbekannte Verben (werden nach Regeln konjugiert)
  isIrregular(inf, db) → bool
  stripAccents(s) → s           // für tolerante Akzent-Prüfung
  grammarOf(inf, db) → { g, base, reflexive, cls }  // g = Grammatik-Schlüssel (inkl. Erbe), cls = Konjugationsklasse
}
```
Formen enthalten **kein Subjektpronomen** (`falo`, `parle`, `parlo`), aber Reflexivpronomen und
Hilfsverben (`me levanto`, `me lève`, `mi alzo`, `tenho falado`, `suis allé`, `sono andato`).
Verneinter Imperativ mit Negation (`não fale`, `ne parle pas`, `non parlare`).
Französisch: Elision gehört zur Form (`m'appelle`). Bei mehreren gleich richtigen Formen eine als
Hauptform, die anderen in `alternatives`.

Test: `test/conjugate-<kurs>.test.js` (node, ohne Framework, wie `test/conjugate.test.js`), deckt
regelmäßige Klassen, alle Rechtschreibregeln und die wichtigen unregelmäßigen Verben in allen Zeiten ab.

## Auslieferung
Neue Sprachpaket-Dateien unter `js/` werden automatisch ausgeliefert (Caddy: `/js/*`, Python-Server: Whitelist `STATIC_DIRS`);
Dateien außerhalb von `css/`, `js/`, `icons/` (z. B. `data/`) nicht. Nach dem Deployen `python3 server/precompress.py` ausführen
(legt `.gz` an) und bei App-Änderungen `VERSION` in `sw.js` erhöhen. Kursbezogene Fehlerberichte (`js/errlog.js`) tragen die Kurs-ID.

## 3. `js/<kurs>/grammar.js` → `window.Grammar`
Wie `js/grammar.js`, Texte direkt auf **Englisch** (HTML erlaubt):
```js
{
  TENSE_INFO: { [tenseId]: { form, use, signal, examples: [Strings mit <b>…</b>], notes?: [..], groups: [groupIds] } },
  GROUPS: [{ id, cat, name, short, desc, test(g, base, reflexive, irregular, cls), examples: [[inf, tenseId]], show?(c) }],
  groupsOf(inf, db, Conj) → [groupIds]
}
```
Gruppen-IDs, die mit `reg-` beginnen, sind „regelmäßig“-Gruppen (werden beim Verb nicht als Tag gezeigt).

## 4. Vokabeln: `data/<kurs>/vocab/*.json` → `node tools/build-vocab-course.mjs <kurs>`
Gleiche Dateinamen wie `data/vocab/`. Jede Datei ist ein Array von:
```json
{ "id": "familia.noun", "w": "a família", "en": "the family", "pos": "noun", "g": "f",
  "lvl": "A1", "topic": "Familie & Personen", "ex": "Minha família é muito grande.",
  "exEn": "My family is very big.", "note": "optional, English" }
```
- `id`: **die id des spanischen Worts** mit derselben Bedeutung (dadurch gelten Icons und Kategorien).
- `topic`: exakt das `topic` des spanischen Eintrags (deutscher Schlüssel, wird übersetzt angezeigt).
- `pos`, `lvl` übernehmen; `g` nach der Zielsprache (kann vom Spanischen abweichen!), Pflicht bei Nomen.
- Nomen mit bestimmtem Artikel; Adjektive mit Endung wie im Spanischen (`casado/a`, `marié(e)`, `sposato/a`).
