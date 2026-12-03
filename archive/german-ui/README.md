# Archived German UI (not part of the app)

Until sw.js `conjuga-v20` Conjuga had a German interface (Spanish course only; pt/fr/it were English-only).
It was removed from the app logic: the UI is English-only and every course is offered to English speakers.
Nothing in this folder is loaded by the app or cached by the service worker.

## How it worked
- `js/course.js`: the `es` course listed `ui: ['de', 'en']`; the UI language was stored in `localStorage['conjuga:lang']`
  (default: browser language) and switched in the stats tab (`#langSeg`, `I18N.setLang()`, then reload).
- `js/i18n.js`: `DICT.de` + `DICT.en` with identical keys; `t(key)` read the active dictionary, `pick(de, en)` chose
  content by language, `topic(name)` translated topic names (the German topic names are still the internal ids).
- Modules (exercises, social, duels, badges, today, welcome, learn, reading, dialogues, speaking) each had a
  `STR = { de: {...}, en: {...} }` dictionary; lessons/learn picked `{en, de}` fields with `L()`.
- Spanish content carried German fields next to English ones: `de`/`exDe`/`note` in `js/vocab-data.js`, `de` in
  `js/verbs.js` and `TENSES.de` in `js/conjugate.js`, `{en, de}` objects in `js/lessons|reading|dialogues/es.json`,
  `de`/`exDe`/`noteDe` in the es packs and `de` in `data/packs/packs.json` and the categories.
- Grammar: `js/grammar.js` held the German texts; `js/grammar-en.js` (`window.GRAMMAR_EN`, applied via `GEN()` in
  `js/app.js`) overrode them when the UI was English.

## Files here
| File | Content |
|---|---|
| `i18n.de.js` | `DICT_DE` (the complete German dictionary) and `TOPICS_EN` (German topic id -> English name) |
| `module-strings.de.js` | the former `de` dictionaries of the modules, keyed by module name |
| `grammar.de.js` | original German `js/grammar.js` (the English texts of `grammar-en.js` are now merged into `js/grammar.js`) |
| `conjugate.de.js` | original `js/conjugate.js` with `TENSES[].de` |
| `verbs.de.js` | original `js/verbs.js` with the German meanings (`de`) |
| `lessons.es.json`, `reading.es.json`, `dialogues.es.json` | original Spanish files with `{en, de}` texts |
| `packs.de.json` | original `data/packs/packs.json` with German pack titles |

## What stays where it is (build sources)
The German source data is still the build input and was deliberately not moved:
`data/vocab/*.json` (German `de`/`exDe`/`note`, also defines ids and topics), `data/vocab-cats/cats.json` (`de` category names),
`data/packs/es/*.json` (`de`/`exDe`/`noteDe`). `tools/build-vocab.mjs` and `tools/build-packs.mjs` ignore the German fields
in their output; `tools/build-vocab.mjs` uses German only as a fallback when a word has no English translation.

## Restoring
Take the original files from git history (commit 13c7bff and earlier) rather than from here: the dictionaries
and `L()`/`STR[lang]` lookups would have to be re-added to each module.
