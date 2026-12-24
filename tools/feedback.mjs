// Gemeldete Fehler auswerten: ordnet jede Meldung der aktuellen Stelle in den Daten zu.
// Eingabe: JSON-Liste aus dem Server (`conjuga_server.py feedback --json`) oder „Copy as JSON“ im Admin-Bereich.
// Aufruf: node tools/feedback.mjs meldungen.json
//
// Je Meldung: Kurs, Nutzer, Text der Meldung und die Fundstelle
//  - Wort  → Datei (data/vocab/…, data/packs/…), aktueller Eintrag; zusammengefasste Wörter über data/vocab-aliases.json
//  - Übung („les:<lektion>#<nr>“) → js/lessons/<kurs>.json, aktuelle Aufgabe; „geändert“, wenn sie seit der Meldung anders ist
import fs from 'fs';
import path from 'path';

const file = process.argv[2];
if (!file) { console.log('Aufruf: node tools/feedback.mjs meldungen.json'); process.exit(1); }
const reports = JSON.parse(fs.readFileSync(file, 'utf8'));
if (!Array.isArray(reports)) { console.log('Erwartet wird eine JSON-Liste.'); process.exit(1); }

const readJson = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null);
const aliases = readJson('data/vocab-aliases.json') || {};

// Wörter je Kurs: id → { file, entry, en }
const vocabCache = {};
function vocabOf(course) {
  if (vocabCache[course]) return vocabCache[course];
  const m = {};
  const coreDir = course === 'es' ? 'data/vocab' : `data/${course}/vocab`;
  if (fs.existsSync(coreDir)) {
    for (const f of fs.readdirSync(coreDir).filter((f) => f.endsWith('.json'))) {
      const en = course === 'es' ? readJson(path.join('data/vocab-en', f)) || {} : {};
      for (const w of readJson(path.join(coreDir, f))) if (w.id) m[w.id] = { file: path.join(coreDir, f), entry: w, en: en[w.id] || {} };
    }
  }
  // Pakete: Quellen mit fester id (Spanisch), sonst die gebauten Dateien in js/packs
  const pdir = `data/packs/${course}`;
  if (fs.existsSync(pdir)) {
    for (const f of fs.readdirSync(pdir).filter((f) => f.endsWith('.json'))) {
      for (const w of readJson(path.join(pdir, f))) if (w.id) m[w.id] = { file: path.join(pdir, f), entry: w, en: {} };
    }
  }
  const built = `js/packs/${course}/all.json`;
  if (fs.existsSync(built)) {
    for (const [p, list] of Object.entries(readJson(built).packs || {})) for (const w of list) if (!m[w.id]) m[w.id] = { file: `${pdir}/${p}.json (gebaut: js/packs/${course}/${p}.json)`, entry: w, en: {} };
  }
  return (vocabCache[course] = m);
}

const lessonCache = {};
const lessonsOf = (course) => lessonCache[course] || (lessonCache[course] = (readJson(`js/lessons/${course}.json`) || { lessons: [] }).lessons);

const when = (t) => new Date((t || 0) * 1000).toISOString().slice(0, 16).replace('T', ' ');
const short = (o) => JSON.stringify(o, (k, v) => (k === 'de' || k === 'exDe' || k === 'noteDe' ? undefined : v));

let open = 0;
for (const r of reports) {
  const course = r.course || 'es', id = String(r.id || '');
  console.log(`\n■ ${when(r.t)} · ${r.user} · [${course}] ${id || '(ohne id)'}`);
  console.log(`  gemeldet: ${r.word || ''}${r.tr ? ' – ' + r.tr : ''}`);
  console.log(`  💬 ${r.text || ''}`);
  if (id.startsWith('les:')) {
    const [lid, n] = id.slice(4).split('#');
    const l = lessonsOf(course).find((x) => x.id === lid), ex = l && l.exercises[+n];
    if (!ex) { console.log(`  ⚠️  Übung nicht gefunden (js/lessons/${course}.json)`); open++; continue; }
    const changed = r.word && !String(r.word).startsWith(String(ex.q));
    console.log(`  → js/lessons/${course}.json · Lektion „${lid}“ · Übung ${n}${changed ? '  (seit der Meldung geändert)' : ''}`);
    console.log(`    ${short(ex)}`);
    if (!changed) open++;
    continue;
  }
  const V = vocabOf(course);
  const target = V[id] ? id : aliases[id];
  const hit = target && V[target];
  if (!hit) { console.log('  ⚠️  Wort nicht gefunden'); open++; continue; }
  const changed = r.word && hit.entry.es !== r.word && hit.entry.w !== r.word;
  console.log(`  → ${hit.file}${target !== id ? `  (zusammengefasst: ${id} → ${target})` : ''}${changed ? '  (seit der Meldung geändert)' : ''}`);
  console.log(`    ${short(hit.entry)}`);
  if (Object.keys(hit.en).length) console.log(`    englisch (data/vocab-en): ${short(hit.en)}`);
  if (!changed) open++;
}
console.log(`\n${reports.length} Meldungen, davon ${open} vermutlich noch offen.`);
