# Grammatik-Lektionen (Tab „Lektionen“)

Pro Kurs eine Datei `js/lessons/<kurs>.json` (es, pt, fr, it), wird erst beim Öffnen des Tabs geladen.
Prüfen: `node tools/check-lessons.mjs`.

```json
{
 "lessons": [
  {
   "id": "comparisons",                 // stabil, nie ändern (Fortschritt hängt daran)
   "icon": "⚖️",
   "level": "A2",                       // A1 | A2 | B1 | B2
   "title": { "en": "Comparisons" },
   "intro": { "en": "<p>HTML explanation …</p>" },  // kurz: Regel, Tabelle, 2–3 Beispiele
   "exercises": [
    { "type": "choice", "q": "Ana es ___ alta que Luis.", "options": ["más", "muy", "tan"], "answer": 0,
      "tr": { "en": "Ana is taller than Luis." },
      "explain": { "en": "más … que = more … than" } },
    { "type": "gap", "q": "Mi casa es ___ grande como la tuya.", "answer": ["tan"],
      "tr": { "en": "…" }, "explain": { "en": "…" } }
   ]
  }
 ]
}
```
- `choice`: 3–4 Optionen, `answer` = Index der richtigen.
- `transform` (Satz umformen): `q` = Ausgangssatz, `task` = Aufgabe (`{ "en": "Report it: …" }`), `start` = vorgegebener Satzanfang (optional),
  `answer` = Liste akzeptierter Fortsetzungen nach `start` (ohne `start`, Satzzeichen am Ende egal), optional `mistakes` wie bei gap.
  ```json
  { "type": "transform", "q": "«Estoy muy cansada», dice Ana.", "task": { "en": "Report it in the past." }, "start": "Ana dijo que",
    "answer": ["estaba muy cansada"], "tr": { "en": "Ana said she was very tired." }, "explain": { "en": "estoy → estaba (backshift)." } }
  ```
- `order` (Wörter ordnen): `words` = Kärtchen in richtiger Reihenfolge (so geschrieben, wie sie angezeigt werden), `extra` = überzählige
  Ablenker-Kärtchen (optional, z. B. `["le"]`), `answer` = Liste akzeptierter Sätze (erste = `words.join(' ')`, jede nutzt genau die Kärtchen),
  `prompt` = Bedeutung, die gebaut werden soll (`{ "en": "I'll give it to you tomorrow." }`).
  ```json
  { "type": "order", "prompt": { "en": "I'll give it to you tomorrow." }, "words": ["Te", "lo", "daré", "mañana"], "extra": ["le"],
    "answer": ["Te lo daré mañana", "Mañana te lo daré"], "explain": { "en": "Indirect before direct pronoun: te lo." } }
  ```
- `error` (Fehler finden): `q` = Satz mit genau einem Fehler, `wrong` = das falsche Wort (oder mehrere zusammenhängende Wörter) genau wie im Satz,
  `fix` = Korrektur(en) (erste wird angezeigt; `""` = Wort streichen).
  ```json
  { "type": "error", "q": "Si tendría dinero, viajaría por el mundo.", "wrong": "tendría", "fix": ["tuviera", "tuviese"],
    "tr": { "en": "If I had money, I would travel the world." }, "explain": { "en": "After si (unreal condition): imperfect subjunctive, never the conditional." } }
  ```
- `gap`: genau eine Lücke `___` in `q` (nur `choice`/`gap` haben eine Lücke); `answer` = Liste akzeptierter Antworten (Akzente tolerant, Groß/klein egal).
- `tr` und `explain` optional, aber erwünscht. Ein Kurs hat 20–25 Lektionen à 10–12 Übungen.
- Abgeschlossen = mindestens 80 % richtig (Spanisch: 100 %, siehe `lessonDone` in js/core/state.js). Fortschritt: `state.stats.lessons[id] = { best, done, t }` (über Geräte abgeglichen).
