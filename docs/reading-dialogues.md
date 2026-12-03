# Lesetexte und Dialoge (Tab „Lernen“)

Pro Kurs `js/reading/<kurs>.json` und `js/dialogues/<kurs>.json` (es, pt, fr, it), erst bei Bedarf geladen.
Texte für Lernende: `en` (Englisch) immer, `de` (Deutsch) zusätzlich nur im Spanischkurs.
`id`s sind stabil (Fortschritt hängt daran). Prüfen: `node tools/check-content.mjs`.

## Lesetexte
```json
{ "texts": [ {
  "id": "cafe-morning", "level": "A1", "icon": "☕",
  "title": { "en": "Morning at the café", "de": "Morgens im Café" },
  "text": "Cada mañana, Lucía va al café de la esquina. Pide un café con leche …",
  "gloss": { "mañana": { "en": "morning", "de": "Morgen" }, "pide": { "en": "orders (pedir)", "de": "bestellt (pedir)" } },
  "questions": [ { "q": { "en": "Where does Lucía go?", "de": "Wohin geht Lucía?" },
                   "options": [ { "en": "To the café", "de": "Ins Café" }, { "en": "…", "de": "…" }, { "en": "…", "de": "…" } ],
                   "answer": 0 } ]
} ] }
```
- `text`: 80–250 Wörter je nach Niveau, Absätze mit `\n\n`. Natürliche Sprache des Kurses (pt = Brasilien).
- `gloss`: Schlüssel = Wortform genau wie im Text, kleingeschrieben (ohne Satzzeichen); möglichst alle Inhaltswörter, die nicht ganz einfach sind. Verbformen mit Infinitiv in Klammern.
- `questions`: 3 Verständnisfragen, je 3 Optionen.
- Pro Kurs 16 Texte: A1 4, A2 5, B1 5, B2 2.

## Dialoge
```json
{ "dialogues": [ {
  "id": "order-coffee", "level": "A1", "icon": "☕",
  "title": { "en": "Ordering a coffee", "de": "Einen Kaffee bestellen" },
  "roles": { "A": { "en": "Waiter", "de": "Kellner" }, "B": { "en": "You", "de": "Du" } },
  "lines": [
    { "who": "A", "text": "¡Hola! ¿Qué le pongo?", "tr": { "en": "Hi! What can I get you?", "de": "Hallo! Was darf es sein?" } },
    { "who": "B", "choices": [
        { "text": "Un café con leche, por favor.", "ok": true,  "tr": { "en": "A white coffee, please.", "de": "Einen Milchkaffee, bitte." } },
        { "text": "Estoy cansado.",               "ok": false, "tr": { "en": "I'm tired.", "de": "Ich bin müde." }, "why": { "en": "Doesn't answer the question.", "de": "Beantwortet die Frage nicht." } },
        { "text": "Adiós.",                        "ok": false, "tr": { "en": "Bye.", "de": "Tschüss." }, "why": { "en": "…", "de": "…" } } ] },
    { "who": "A", "text": "Muy bien. ¿Algo más?", "tr": { "en": "…", "de": "…" } }
  ]
} ] }
```
- Rolle `B` = Lernende(r): Zeilen mit `choices` (3 Optionen, genau eine `ok`). Rolle `A`-Zeilen haben `text` + `tr`.
- 6–12 Zeilen, davon 3–5 Auswahlstellen. Pro Kurs 12 Dialoge (A1 4, A2 4, B1 3, B2 1), Alltag/Reise.
