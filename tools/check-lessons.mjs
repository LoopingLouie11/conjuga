// Prüft js/lessons/<kurs>.json gegen docs/lessons.md. Aufruf: node tools/check-lessons.mjs [kurs]
import fs from 'fs';
const courses = process.argv[2] ? [process.argv[2]] : ['es', 'pt', 'fr', 'it', 'en'];
let bad = 0;
for (const c of courses) {
  const f = `js/lessons/${c}.json`;
  if (!fs.existsSync(f)) { console.log(`${c}: fehlt`); bad++; continue; }
  let d; try { d = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { console.log(`${c}: ungültiges JSON ${e.message}`); bad++; continue; }
  const p = [], ids = new Set(); let ex = 0;
  for (const l of d.lessons || []) {
    const w = `${c}/${l.id}`;
    if (!l.id || ids.has(l.id)) p.push(`${w}: id fehlt/doppelt`); ids.add(l.id);
    if (!['A1', 'A2', 'B1', 'B2'].includes(l.level)) p.push(`${w}: level`);
    const tk = c === 'en' ? 'es' : 'en'; // Kurs en: Übersetzungen auf Spanisch
    for (const k of ['title', 'intro']) { if (!l[k]?.[tk]) p.push(`${w}: ${k}.${tk} fehlt`); }
    if (!Array.isArray(l.exercises) || l.exercises.length < 8) p.push(`${w}: zu wenige Übungen`);
    (l.exercises || []).forEach((e, i) => {
      ex++;
      const q = `${w}#${i + 1}`;
      if ((e.q || '').split('___').length !== 2) p.push(`${q}: genau eine Lücke ___ nötig`);
      if (e.type === 'choice') {
        if (!Array.isArray(e.options) || e.options.length < 2 || !(e.answer >= 0 && e.answer < e.options.length)) p.push(`${q}: choice ungültig`);
        // why (optional): pro Option eine Erklärung (null bei der richtigen), Übersetzungsobjekt mit Schlüssel tk
        if (e.why != null && (!Array.isArray(e.why) || e.why.length !== (e.options || []).length || e.why.some((x, j) => j !== e.answer && x != null && !x[tk]))) p.push(`${q}: why muss je Option {${tk}} oder null sein`);
        if (new Set((e.options || []).map((o) => String(o).trim().toLowerCase())).size !== (e.options || []).length) p.push(`${q}: doppelte Option`);
      }
      else if (e.type === 'gap') {
        if (!Array.isArray(e.answer) || !e.answer.length) p.push(`${q}: gap braucht answer-Liste`);
        // mistakes (optional): [{ a: [falsche Antworten], why: {tk} }]
        if (e.mistakes != null && (!Array.isArray(e.mistakes) || e.mistakes.some((m) => !Array.isArray(m.a) || !m.a.length || !m.why?.[tk] || m.a.some((w) => (e.answer || []).map((x) => x.toLowerCase()).includes(String(w).toLowerCase()))))) p.push(`${q}: mistakes ungültig (a-Liste, why.${tk}, keine richtige Antwort)`);
      }
      else p.push(`${q}: unbekannter Typ ${e.type}`);
    });
  }
  console.log(`${c}: ${(d.lessons || []).length} Lektionen, ${ex} Übungen${p.length ? ` – ${p.length} Probleme` : ' – ok'}`);
  if (p.length) { bad++; console.log('  - ' + p.slice(0, 30).join('\n  - ')); }
}
process.exit(bad ? 1 : 0);
