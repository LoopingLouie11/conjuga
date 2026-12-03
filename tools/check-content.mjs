// Prüft js/reading/<kurs>.json und js/dialogues/<kurs>.json (Format: docs/reading-dialogues.md)
// Aufruf: node tools/check-content.mjs [kurs]
import fs from 'fs';
const courses = process.argv[2] ? [process.argv[2]] : ['es', 'pt', 'fr', 'it', 'en'];
const LV = ['A1', 'A2', 'B1', 'B2'];
let bad = 0;
const TK = { en: 'es' }; // Kurs en: Übersetzungen auf Spanisch (Schlüssel "es"); alle anderen: "en"
const tx = (o, c, w, p) => { const k = TK[c] || 'en'; if (!o || !o[k]) p.push(`${w}: ${k} fehlt`); };
for (const c of courses) {
  const p = [];
  let r = null, d = null;
  try { r = JSON.parse(fs.readFileSync(`js/reading/${c}.json`, 'utf8')); } catch (e) { p.push(`reading: ${e.message}`); }
  try { d = JSON.parse(fs.readFileSync(`js/dialogues/${c}.json`, 'utf8')); } catch (e) { p.push(`dialogues: ${e.message}`); }
  const ids = new Set();
  for (const t of r?.texts || []) {
    const w = `${c}/reading/${t.id}`;
    if (!t.id || ids.has(t.id)) p.push(`${w}: id`); ids.add(t.id);
    if (!LV.includes(t.level)) p.push(`${w}: level`);
    tx(t.title, c, w + ' title', p);
    if (!t.text || t.text.split(/\s+/).length < 50) p.push(`${w}: Text zu kurz`);
    const words = new Set((t.text || '').toLowerCase().split(/[^\p{L}'’-]+/u));
    for (const [k, v] of Object.entries(t.gloss || {})) { if (!words.has(k)) p.push(`${w}: gloss "${k}" nicht im Text`); tx(v, c, `${w} gloss ${k}`, p); }
    if (Object.keys(t.gloss || {}).length < 8) p.push(`${w}: zu wenig gloss`);
    if ((t.questions || []).length < 3) p.push(`${w}: <3 Fragen`);
    for (const q of t.questions || []) { tx(q.q, c, w + ' q', p); if (!(q.answer >= 0 && q.answer < (q.options || []).length)) p.push(`${w}: answer`); (q.options || []).forEach((o) => tx(o, c, w + ' opt', p)); }
  }
  for (const g of d?.dialogues || []) {
    const w = `${c}/dialogue/${g.id}`;
    if (!g.id || ids.has(g.id)) p.push(`${w}: id`); ids.add(g.id);
    if (!LV.includes(g.level)) p.push(`${w}: level`);
    tx(g.title, c, w + ' title', p); tx(g.roles?.A, c, w + ' roleA', p); tx(g.roles?.B, c, w + ' roleB', p);
    let ch = 0;
    for (const l of g.lines || []) {
      if (l.choices) { ch++; if (l.choices.filter((x) => x.ok).length !== 1) p.push(`${w}: genau eine ok-Option nötig`); l.choices.forEach((x) => { if (!x.text) p.push(`${w}: choice text`); tx(x.tr, c, w + ' choice tr', p); }); }
      else { if (!l.text) p.push(`${w}: line text`); tx(l.tr, c, w + ' tr', p); }
    }
    if (ch < 3) p.push(`${w}: <3 Auswahlstellen`);
  }
  console.log(`${c}: ${(r?.texts || []).length} Texte, ${(d?.dialogues || []).length} Dialoge${p.length ? ` – ${p.length} Probleme` : ' – ok'}`);
  if (p.length) { bad++; console.log('  - ' + p.slice(0, 25).join('\n  - ')); }
}
process.exit(bad ? 1 : 0);
