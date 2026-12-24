// Baut die Zusatz-Vokabelpakete: data/packs/<kurs>/<paket>.json → js/packs/<kurs>/<paket>.json + index.json
// Output has English fields only (en/exEn/noteEn); German fields (de/exDe/noteDe) in the es sources are ignored (archived in archive/german-ui).
// Pakete werden erst geladen, wenn ein Nutzer sie hinzufügt. IDs: pk.<paket>.<slug> (nie ändern – Lernstand hängt daran).
// Kurs en (Englisch für Spanischsprachige): Zielphrase in "w", spanische Bedeutung in "en", spanische Notiz in "note"; Paketnamen siehe NAMES_ES.
// Aufruf: node tools/build-packs.mjs
import fs from 'fs';
import path from 'path';

const { packs } = JSON.parse(fs.readFileSync('data/packs/packs.json', 'utf8'));
const POS = ['noun', 'verb', 'adj', 'adv', 'prep', 'conj', 'pron', 'num', 'phrase', 'other'];
const LVL = ['A1', 'A2', 'B1', 'B2'];
const slug = (s) => s.toLowerCase().replace(/^(el\/la|los\/las|el|la|los|las|o|a|os|as|le|les|l'|il|lo|i|gli)\s+/, '').replace(/^l'/, '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

// Paketnamen für den Kurs en (Spanisch); die anderen Kurse nutzen den englischen Namen aus packs.json
const NAMES_ES = { travel: 'Viajes y aeropuerto', work: 'Trabajo y oficina', kitchen: 'Cocina', health: 'Salud y médico', tech: 'Tecnología e internet', feelings: 'Sentimientos y relaciones', nature: 'Naturaleza y medio ambiente', sport: 'Deporte y fitness', idioms: 'Modismos y refranes', travelphrases: 'Frases para viajar', restaurant: 'En el restaurante', shopping: 'De compras', smalltalk: 'Conversación informal', emergency: 'Emergencias', household: 'Vida cotidiana y hogar', slang: 'Lenguaje coloquial',
  dating: 'Citas y relaciones', nightlife: 'Salir de fiesta', university: 'Escuela y universidad', money: 'Dinero y banco',
  culture: 'Cine, música y libros', driving: 'Coche y conducir', socialmedia: 'Móvil y redes sociales', opinions: 'Opiniones y debates' };

// vorhandener Grundwortschatz je Kurs (Duplikate vermeiden)
function baseWords(course) {
  const dir = course === 'es' ? 'data/vocab' : `data/${course}/vocab`;
  const set = new Set();
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    for (const w of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) set.add((w.es || w.w).toLowerCase() + '|' + w.pos);
  }
  return set;
}

for (const course of ['es', 'pt', 'fr', 'it', 'en']) {
  const src = `data/packs/${course}`;
  if (!fs.existsSync(src)) continue;
  const base = baseWords(course), index = [], problems = [], bundle = {};
  fs.mkdirSync(`js/packs/${course}`, { recursive: true });
  for (const p of packs) {
    const file = path.join(src, p.id + '.json');
    if (!fs.existsSync(file)) { problems.push(`${p.id}: Datei fehlt`); continue; }
    let list;
    try { list = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { problems.push(`${p.id}: ungültiges JSON`); continue; }
    const out = [], ids = new Set();
    for (const w of list) {
      const need = ['w', 'en', 'pos', 'lvl'];
      const miss = need.filter((k) => !w[k]);
      if (miss.length) { problems.push(`${p.id}: ${w.w || '?'} – fehlt ${miss.join(', ')}`); continue; }
      if (!POS.includes(w.pos) || !LVL.includes(w.lvl)) { problems.push(`${p.id}: ${w.w} – pos/lvl ungültig`); continue; }
      if (w.pos === 'noun' && !w.g && course !== 'en') problems.push(`${p.id}: ${w.w} – Nomen ohne Genus`);
      if (base.has(w.w.toLowerCase() + '|' + w.pos)) { problems.push(`${p.id}: ${w.w} – schon im Grundwortschatz, übersprungen`); continue; }
      // Spanisch: feste IDs in den Quelldateien (Feld id), damit Korrekturen am Wort den Lernstand nicht verlieren
      let id = w.id;
      if (!id) {
        id = `pk.${p.id}.${slug(w.w)}`; let n = 2;
        while (ids.has(id)) id = `pk.${p.id}.${slug(w.w)}${n++}`;
      }
      if (ids.has(id)) { problems.push(`${p.id}: ${w.w} – doppelte ID ${id}`); continue; }
      ids.add(id);
      const e = { id, es: w.w, en: w.en, pos: w.pos };
      if (w.g) e.g = w.g;
      e.lvl = w.lvl;
      e.topic = 'pack:' + p.id;
      for (const [k, to] of [['ex', 'ex'], ['exEn', 'exEn'], ['icon', 'icon']]) if (w[k]) e[to] = w[k];
      if (w.note) e.noteEn = w.note;
      out.push(e);
    }
    fs.writeFileSync(`js/packs/${course}/${p.id}.json`, JSON.stringify(out));
    bundle[p.id] = out;
    index.push({ ...p, ...(course === 'en' ? { en: NAMES_ES[p.id] || p.en } : {}), count: out.length });
  }
  fs.writeFileSync(`js/packs/${course}/index.json`, JSON.stringify({ packs: index }));
  // Alle Pakete in einer Datei: die App lädt sie, wenn mehrere Pakete aktiv sind (Spanisch: alle automatisch) – 1 statt 24 Anfragen
  fs.writeFileSync(`js/packs/${course}/all.json`, JSON.stringify({ packs: bundle }));
  console.log(`${course}: ${index.map((p) => `${p.id} ${p.count}`).join(' · ')}`);
  if (problems.length) console.log('  - ' + problems.join('\n  - '));
}
