// Baut js/vocab-data.js aus data/vocab/*.json.
// - prüft das Format, entfernt Duplikate (gleiches es + Wortart)
// - vergibt fehlende IDs und schreibt sie in die Quelldatei zurück (IDs bleiben danach stabil!)
// Aufruf: node tools/build-vocab.mjs
import fs from 'fs';
import path from 'path';

const DIR = 'data/vocab';
const POS = ['noun', 'verb', 'adj', 'adv', 'prep', 'conj', 'pron', 'num', 'phrase', 'other'];
const LVL = ['A1', 'A2', 'B1'];
const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).sort();

const slug = (s) => s.toLowerCase()
  .replace(/^(el\/la|los\/las|el|la|los|las)\s+/, '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/ñ/g, 'n').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

// Vergleichsschlüssel: ohne Artikel, ohne -/a-Endung, ohne Satzzeichen
const normKey = (s) => s.toLowerCase()
  .replace(/^(el\/la|los\/las|el|la|los|las)\s+/, '')
  .replace(/\/(a|as|la|una)\b/g, '').replace(/\s*\/\s*la\s+\S+/, '')
  .replace(/[¿?¡!.,]/g, '').trim();
// Englische Übersetzungen: data/vocab-en/*.json = { id: { en, exEn, noteEn } }
const EN = {};
const EN_DIR = 'data/vocab-en';
if (fs.existsSync(EN_DIR)) {
  for (const f of fs.readdirSync(EN_DIR).filter((f) => f.endsWith('.json'))) Object.assign(EN, JSON.parse(fs.readFileSync(path.join(EN_DIR, f), 'utf8')));
}
// Emoji-Icons: data/vocab-icons/*.json = { id: emoji }
const ICONS = {};
if (fs.existsSync('data/vocab-icons')) {
  for (const f of fs.readdirSync('data/vocab-icons').filter((f) => f.endsWith('.json'))) Object.assign(ICONS, JSON.parse(fs.readFileSync(path.join('data/vocab-icons', f), 'utf8')));
}
// Feine Kategorien: data/vocab-cats/cats.json = { categories: [...], words: { id: catId } }
const CATS = fs.existsSync('data/vocab-cats/cats.json') ? JSON.parse(fs.readFileSync('data/vocab-cats/cats.json', 'utf8')) : {};
const out = [], seen = new Map(), ids = new Set(), problems = [];
// vorhandene IDs zuerst einsammeln, damit neue nicht kollidieren
const data = files.map((f) => [f, JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'))]);
for (const [, list] of data) for (const w of list) if (w.id) ids.add(w.id);

for (const [file, list] of data) {
  let changed = false;
  for (const w of list) {
    const where = `${file}: ${w.es}`;
    for (const k of ['es', 'de', 'pos', 'lvl', 'topic']) if (!w[k]) problems.push(`${where} – Feld fehlt: ${k}`);
    if (!POS.includes(w.pos)) problems.push(`${where} – unbekannte Wortart ${w.pos}`);
    if (!LVL.includes(w.lvl)) problems.push(`${where} – unbekanntes Niveau ${w.lvl}`);
    if (w.g && !['m', 'f', 'mf'].includes(w.g)) problems.push(`${where} – unbekanntes Genus ${w.g}`);
    if (!w.id) {
      let base = `${slug(w.es)}.${w.pos}`, id = base, n = 2;
      while (ids.has(id)) id = `${base}${n++}`;
      w.id = id; ids.add(id); changed = true;
    }
    const key = `${normKey(w.es)}|${w.pos}`;
    if (seen.has(key)) { problems.push(`Duplikat entfernt: ${w.es} (${file}, schon in ${seen.get(key)})`); w._dup = true; changed = true; continue; }
    seen.set(key, file);
    const e = { id: w.id, es: w.es, de: w.de, pos: w.pos };
    if (w.g) e.g = w.g;
    Object.assign(e, { lvl: w.lvl, topic: w.topic });
    for (const k of ['ex', 'exDe', 'note']) if (w[k]) e[k] = w[k];
    if (ICONS[w.id]) e.icon = ICONS[w.id];
    if (CATS.words && CATS.words[w.id]) e.cat = CATS.words[w.id];
    const en = EN[w.id];
    if (en) for (const k of ['en', 'exEn', 'noteEn']) if (en[k]) e[k] = en[k];
    out.push(e);
  }
  if (changed) fs.writeFileSync(path.join(DIR, file), JSON.stringify(list.filter((w) => !w._dup), null, 1) + '\n');
}

fs.writeFileSync('js/vocab-data.js',
  '// Automatisch erzeugt aus data/vocab/*.json – nicht von Hand bearbeiten (node tools/build-vocab.mjs)\n' +
  `self.VOCAB = ${JSON.stringify(out)};\n` +
  `self.VOCAB_CATS = ${JSON.stringify((CATS.categories || []).filter((c) => out.some((w) => w.cat === c.id)))};\n`);
const byTopic = {};
for (const w of out) byTopic[w.topic] = (byTopic[w.topic] || 0) + 1;
console.log(`${out.length} Wörter aus ${files.length} Dateien · Englisch: ${out.filter((w) => w.en).length} · Icons: ${out.filter((w) => w.icon).length} · Kategorien: ${(CATS.categories || []).length}`);
if (CATS.words) { const n = out.filter((w) => !w.cat).length; if (n) problems.push(`${n} Wörter ohne Kategorie`); }
const missingEn = out.filter((w) => !w.en).length;
if (Object.keys(EN).length && missingEn) problems.push(`${missingEn} Wörter ohne englische Übersetzung`);
console.log(byTopic);
if (problems.length) console.log('Hinweise:\n- ' + problems.join('\n- '));
