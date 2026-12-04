/*
 * Tab „Lernen“: Hub mit vier Bereichen (Lektionen · Lesen · Dialoge · Sprechen).
 * Die Bereiche sind eigene Module (lessons.js, reading.js, dialogues.js, speaking.js), die sich mit
 * Learn.register(id, { render(el), back(), stop() }) anmelden. Jeder Bereich hat einen eigenen Container.
 * Gemeinsame Helfer: Learn.util (Texte, JSON laden, Vorlesen).
 * Schnittstelle zu app.js: Learn.render(), Learn.back().
 */
(function () {
  'use strict';
  const A = window.App;
  const { esc } = A;
  const I = window.I18N;

  const TXT = {
    en: { lessons: 'Lessons', reading: 'Read', dialogues: 'Dialogues', speaking: 'Speak', title: 'Learn' },
    es: { lessons: 'Lecciones', reading: 'Leer', dialogues: 'Diálogos', speaking: 'Hablar', title: 'Aprender' },
  };
  // Modul-Wörterbuch { en: {...}, es: {...} } → (key, vars) => Text der Oberflächensprache
  const mk = (dict) => {
    const flat = dict.en ? I.dict(dict) : dict; // schon aufgelöstes Wörterbuch (I18N.dict) oder { en, es }
    return (k, v) => {
      let s = flat[k];
      if (s == null) s = k;
      if (v) for (const [a, b] of Object.entries(v)) s = s.split('{' + a + '}').join(b);
      return s;
    };
  };
  const tx = mk(TXT);
  // Mehrsprachiges Feld { en, es, de } → Text der Oberflächensprache
  const L = I.tx;

  const mods = {};
  const ORDER = ['lessons', 'reading', 'dialogues', 'speaking'];
  let seg = 'lessons';
  try { const s = localStorage.getItem('conjuga:learnSeg'); if (ORDER.includes(s)) seg = s; } catch (e) { /* kein Speicher */ }
  let built = false;
  // Wirksamer Bereich: im einfachen Modus nur „Lektionen“ (der gemerkte Bereich bleibt gespeichert)
  const cur = () => (A.simple() ? 'lessons' : seg);
  const root = () => document.getElementById('view-lessons');

  function register(id, mod) { mods[id] = mod; }

  function stopAudio() {
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* egal */ }
  }

  function build() {
    root().innerHTML = `<div class="segmented learn-seg" id="learnSeg" role="tablist"></div>` +
      ORDER.map((id) => `<div class="learn-pane hidden" id="learn-${id}"></div>`).join('');
    // Lektionen schreiben in #learnLessons
    root().querySelector('#learn-lessons').id = 'learnLessons';
    root().querySelector('#learnSeg').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-seg]');
      if (b && b.dataset.seg !== cur()) select(b.dataset.seg);
    });
    built = true;
  }

  const pane = (id) => root().querySelector(id === 'lessons' ? '#learnLessons' : '#learn-' + id);

  function drawSeg() {
    root().querySelector('#learnSeg').innerHTML = ORDER.map((id) =>
      `<button type="button" role="tab" data-seg="${id}" class="${id === cur() ? 'on' : ''}" aria-selected="${id === cur()}">${esc(tx(id))}</button>`).join('');
    ORDER.forEach((id) => pane(id).classList.toggle('hidden', id !== cur()));
  }

  function select(id) {
    const prev = mods[cur()];
    if (prev && prev.stop) prev.stop();
    stopAudio();
    seg = id;
    try { localStorage.setItem('conjuga:learnSeg', id); } catch (e) { /* kein Speicher */ }
    render();
  }

  function render() {
    if (!built || !root().querySelector('#learnSeg')) { built = false; build(); }
    drawSeg();
    const m = mods[cur()];
    if (cur() === 'lessons') { if (window.Lessons) window.Lessons.render(); return; }
    if (m) m.render(pane(cur()));
    window.scrollTo(0, 0);
  }

  // Zurück-Taste der Kopfzeile: true = behandelt
  function back() {
    if (cur() === 'lessons') return window.Lessons ? window.Lessons.back() : false;
    const m = mods[cur()];
    return !!(m && m.back && m.back());
  }

  // Titel/Zurück-Taste für Unterbereiche
  function head(title, canBack) {
    A.setTitle(title || tx('title'));
    A.setBack(!!canBack);
  }

  // Inhalte (js/<art>/<kurs>.json) laden und merken
  const cache = {};
  function loadJson(kind, key) {
    if (cache[kind] && cache[kind].data) return Promise.resolve(cache[kind].data);
    if (cache[kind] && cache[kind].p) return cache[kind].p;
    const url = 'js/' + kind + '/' + window.COURSE.id + '.json';
    const p = fetch(url)
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((j) => {
        const data = Array.isArray(j[key]) ? j[key] : [];
        cache[kind] = { data };
        if ('serviceWorker' in navigator) navigator.serviceWorker.ready.then((r) => r.active && r.active.postMessage({ cache: ['./' + url] })).catch(() => {});
        return data;
      })
      .catch((e) => { cache[kind] = null; throw e; });
    cache[kind] = { p };
    return p;
  }

  // Ganzen Satz vorlesen (ohne Kürzen an Kommas)
  const speak = (text, opts) => (window.Speech ? window.Speech.speak(text, { raw: true, ...(opts || {}) }) : false);

  // Fortschritt eines Bereichs schreiben
  function saveProgress(kind, id, patch) {
    const st = A.state.stats;
    st[kind] = st[kind] || {};
    st[kind][id] = Object.assign(st[kind][id] || {}, patch, { t: Date.now() });
    A.state.statsUpdated = Date.now();
    A.save();
  }

  window.Learn = { render, back, register, select, stop: stopAudio, util: { mk, L, loadJson, speak, head, saveProgress, tx } };
})();
