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
   "title": { "en": "Comparisons", "de": "Vergleiche" },      // "de" nur im Spanischkurs
   "intro": { "en": "<p>HTML explanation …</p>", "de": "…" },  // kurz: Regel, Tabelle, 2–3 Beispiele
   "exercises": [
    { "type": "choice", "q": "Ana es ___ alta que Luis.", "options": ["más", "muy", "tan"], "answer": 0,
      "tr": { "en": "Ana is taller than Luis.", "de": "Ana ist größer als Luis." },
      "explain": { "en": "más … que = more … than", "de": "más … que = mehr … als" } },
    { "type": "gap", "q": "Mi casa es ___ grande como la tuya.", "answer": ["tan"],
      "tr": { "en": "…", "de": "…" }, "explain": { "en": "…", "de": "…" } }
   ]
  }
 ]
}
```
- `choice`: 3–4 Optionen, `answer` = Index der richtigen.
- `gap`: genau eine Lücke `___` in `q`; `answer` = Liste akzeptierter Antworten (Akzente tolerant, Groß/klein egal).
- `tr` und `explain` optional, aber erwünscht. Ein Kurs hat 20–25 Lektionen à 10–12 Übungen.
- Abgeschlossen = mindestens 80 % richtig. Fortschritt: `state.stats.lessons[id] = { best, done, t }` (über Geräte abgeglichen).
