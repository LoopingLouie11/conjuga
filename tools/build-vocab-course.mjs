// Baut js/<kurs>/vocab-data.js aus data/<kurs>/vocab/*.json (Kurse pt, fr, it – nur Englisch; Kurs en = Englisch für Spanischsprachige).
// Icons und Kategorien kommen über die gemeinsame id aus data/vocab-icons und data/vocab-cats.
// Aufruf: node tools/build-vocab-course.mjs pt   (oder fr, it, en)
// Kurs en: Zielwort in "w" (ohne Genus; Nomen mit the, Verben mit to), das Feld "en" enthält die SPANISCHE Bedeutung, "note" ist ebenfalls spanisch.
// Ausgabe hat dieselbe Form wie js/vocab-data.js; das Zielwort steht (wie beim Spanischen) im Feld "es".
import fs from 'fs';
import path from 'path';

const course = process.argv[2];
if (!['pt', 'fr', 'it', 'en'].includes(course)) { console.error('Kurs angeben: pt | fr | it | en'); process.exit(1); }
const DIR = `data/${course}/vocab`;
const POS = ['noun', 'verb', 'adj', 'adv', 'prep', 'conj', 'pron', 'num', 'phrase', 'other'];
const LVL = ['A1', 'A2', 'B1'];

const ICONS = {};
for (const f of fs.readdirSync('data/vocab-icons').filter((f) => f.endsWith('.json'))) Object.assign(ICONS, JSON.parse(fs.readFileSync(path.join('data/vocab-icons', f), 'utf8')));
const CATS = JSON.parse(fs.readFileSync('data/vocab-cats/cats.json', 'utf8'));
// Kurs en (Oberfläche Spanisch): Kategorienamen auf Spanisch im Feld en
const CAT_ES = course === 'en' ? JSON.parse(fs.readFileSync('data/vocab-cats/es.json', 'utf8')) : null;
const TOPICS = new Set(CATS.categories.map((c) => c.topic));

const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).sort() : [];
const out = [], seen = new Map(), ids = new Set(), problems = [];
// Vergleichsschlüssel: bei Nomen ohne bestimmten Artikel (sonst würde z. B. „un peu“ zu „peu“)
const normKey = (s, pos) => {
  let k = s.toLowerCase().replace(/[?!.,¿¡]/g, '').trim();
  if (course === 'en') { k = k.replace(/^(the|a|an)\s+/, ''); if (pos === 'verb') k = k.replace(/^to\s+/, ''); return k; }
  if (pos === 'noun') k = k.replace(/^(o|a|os|as|le|la|les|il|lo|i|gli)\s+/, '').replace(/^l['’]/, '');
  return k;
};

for (const file of files) {
  let list;
  try { list = JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8')); } catch (e) { problems.push(`${file}: ungültiges JSON (${e.message})`); continue; }
  if (!Array.isArray(list)) { problems.push(`${file}: kein Array`); continue; }
  for (const w of list) {
    const where = `${file}: ${w.w || w.id}`;
    let bad = false;
    for (const k of ['id', 'w', 'en', 'pos', 'lvl', 'topic']) if (!w[k]) { problems.push(`${where} – Feld fehlt: ${k}`); bad = true; }
    if (bad) continue;
    if (!POS.includes(w.pos)) problems.push(`${where} – unbekannte Wortart ${w.pos}`);
    if (!LVL.includes(w.lvl)) problems.push(`${where} – unbekanntes Niveau ${w.lvl}`);
    if (!TOPICS.has(w.topic)) problems.push(`${where} – unbekanntes Thema ${w.topic}`);
    if (w.g && !['m', 'f', 'mf'].includes(w.g)) problems.push(`${where} – unbekanntes Genus ${w.g}`);
    if (w.pos === 'noun' && !w.g && course !== 'en') problems.push(`${where} – Nomen ohne Genus`);
    if (ids.has(w.id)) { problems.push(`${where} – doppelte id ${w.id}`); continue; }
    const key = `${normKey(w.w, w.pos)}|${w.pos}|${w.pos === 'noun' ? w.g || '' : ''}`; // Genus zählt: o grama ≠ a grama
    if (seen.has(key)) { problems.push(`Duplikat übersprungen: ${w.w} (${file}, schon in ${seen.get(key)})`); continue; }
    seen.set(key, file); ids.add(w.id);
    const e = { id: w.id, es: w.w, en: w.en, pos: w.pos };
    if (w.g) e.g = w.g;
    Object.assign(e, { lvl: w.lvl, topic: w.topic });
    if (w.ex) e.ex = w.ex;
    if (w.exEn) e.exEn = w.exEn;
    if (w.note) e.noteEn = w.note;
    if (ICONS[w.id]) e.icon = ICONS[w.id];
    if (CATS.words[w.id]) e.cat = CATS.words[w.id];
    out.push(e);
  }
}

fs.mkdirSync(`js/${course}`, { recursive: true });
fs.writeFileSync(`js/${course}/vocab-data.js`,
  `// Automatisch erzeugt aus data/${course}/vocab/*.json – nicht von Hand bearbeiten (node tools/build-vocab-course.mjs ${course})\n` +
  `self.VOCAB = ${JSON.stringify(out)};\n` +
  `self.VOCAB_CATS = ${JSON.stringify(CATS.categories.filter((c) => out.some((w) => w.cat === c.id)).map(({ de, ...c }) => (CAT_ES ? { ...c, en: CAT_ES[c.id] || c.en } : c)))};\n`);
console.log(`${course}: ${out.length} Wörter aus ${files.length} Dateien · Icons: ${out.filter((w) => w.icon).length} · ohne Kategorie: ${out.filter((w) => !w.cat).length}`);
if (problems.length) console.log('Hinweise:\n- ' + problems.join('\n- '));
