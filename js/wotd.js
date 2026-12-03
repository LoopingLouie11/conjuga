/*
 * Wort des Tages: pro Datum und Kurs deterministisch (gleich für alle Freunde), Auswahl per Hash aus Vokabeln und Zusatzpaketen
 * (bevorzugt A2–B2, Nomen/Verben/Redewendungen mit Beispielsatz). Chip „📖 Word“ in der Leiste im Tab Üben (js/motiv.js) klappt die Karte auf.
 * Die großen Vokabeldaten werden erst beim Aufklappen geladen; „gesehen“ wird pro Tag und Kurs gemerkt.
 */
(function () {
  'use strict';
  const A = window.App, COURSE = window.COURSE, I18N = window.I18N;
  const { esc, $ } = A;
  const STR = I18N.dict({
    en: {
      title: 'Word of the day', add: '+ Add to my words', inDeck: '✓ in your deck', added: '✓ Added', listen: 'Listen',
      loading: 'Loading …', fail: 'Could not load the word. Check your connection.',
    },
    es: {
      title: 'Palabra del día', add: '+ Añadir a mis palabras', inDeck: '✓ ya en tu mazo', added: '✓ Añadida', listen: 'Escuchar',
      loading: 'Cargando …', fail: 'No se pudo cargar la palabra. Revisa tu conexión.',
    },
  });
  const POS_OK = new Set(['noun', 'verb', 'phrase']);
  const LVL_OK = new Set(['A2', 'B1', 'B2']);
  const PACK_DIR = 'js/packs/' + COURSE.id + '/';
  const SEEN_KEY = 'conjuga:wotd:' + COURSE.id;
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* kein Speicher */ } return null; };

  // FNV-1a über „Datum|Kurs“
  function hash(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h >>> 0;
  }
  function pickFrom(list, h) {
    const tiers = [
      list.filter((w) => w.ex && POS_OK.has(w.pos) && LVL_OK.has(w.lvl)),
      list.filter((w) => w.ex && POS_OK.has(w.pos)),
      list.filter((w) => w.ex),
      list,
    ];
    const pool = tiers.find((x) => x.length);
    return pool ? pool[h % pool.length] : null;
  }
  // Ein Pack-Tag je ~4 Tage (nur das gewählte Pack wird geladen); sonst aus dem Grundwortschatz
  async function wordFor(day) {
    const h = hash(day + '|' + COURSE.id);
    if (h % 4 === 0) {
      try {
        const idx = (await (await fetch(PACK_DIR + 'index.json')).json()).packs || [];
        if (idx.length) {
          const p = idx[(h >>> 3) % idx.length];
          const list = await (await fetch(PACK_DIR + p.id + '.json')).json();
          const w = pickFrom(list.map((x) => ({ ...x, pack: p.id })), h >>> 5);
          if (w) return w;
        }
      } catch (e) { /* offline: Grundwortschatz */ }
    }
    await A.needVocab();
    return pickFrom(window.VOCAB || [], h >>> 5);
  }

  let cache = null; // { day, w }
  async function today() {
    const day = A.dayKey();
    if (!cache || cache.day !== day) cache = { day, w: await wordFor(day) };
    return cache.w;
  }
  const seenToday = () => LS(SEEN_KEY) === A.dayKey();
  function markSeen() { if (!seenToday()) { LS(SEEN_KEY, A.dayKey()); dot(); } }
  function dot() { const d = $('#chipWordDot'); if (d) d.classList.toggle('hidden', seenToday()); }

  const tr = (w) => I18N.pick(w.de, w.en) || '';
  const POS_NAME = { noun: 'noun', verb: 'verb', phrase: 'phrase', adj: 'adj.', adv: 'adv.' };

  async function render() {
    const box = $('#wotdBody');
    if (!box) return;
    box.innerHTML = `<p class="loading"><i class="spin"></i>${esc(STR.loading)}</p>`;
    let w;
    try { w = await today(); } catch (e) { w = null; }
    if (!w) { box.innerHTML = `<p class="hint">${esc(STR.fail)}</p>`; return; }
    if (A.needVocab && !window.VOCAB) A.needVocab().catch(() => {}); // fürs Nachschlagen im Beispiel
    const V = window.Vocab;
    const have = () => !!(V && V.inDeck && V.inDeck(w));
    box.innerHTML = `<div class="wotd-top"><span class="wotd-tag">${esc(STR.title)}</span><span class="wotd-meta">${esc([w.lvl, POS_NAME[w.pos] || w.pos].filter(Boolean).join(' · '))}</span></div>
      <div class="wotd-word"><b>${esc(w.es)}</b><button type="button" class="wotd-say" aria-label="${esc(STR.listen)}">🔊</button></div>
      <div class="wotd-tr">${esc(tr(w))}</div>
      ${w.ex ? `<div class="wotd-ex"><span class="wotd-ext">${esc(w.ex)}</span><small>${esc(I18N.pick(w.exDe, w.exEn) || '')}</small></div>` : ''}
      <button type="button" class="btn small ${have() ? '' : 'primary'} wotd-add" ${have() ? 'disabled' : ''}>${esc(have() ? STR.inDeck : STR.add)}</button>`;
    if (window.Lookup) window.Lookup.attach(box.querySelector('.wotd-ext'), {});
    box.querySelector('.wotd-say').addEventListener('click', () => { if (window.Speech) window.Speech.speak(w.es, {}); });
    const add = box.querySelector('.wotd-add');
    add.addEventListener('click', () => {
      if (!V || !V.queue) return;
      V.queue(w);
      add.disabled = true; add.classList.remove('primary'); add.textContent = STR.added;
    });
  }

  function init() {
    const panel = $('#motivWord');
    if (!panel) return;
    panel.innerHTML = '<div class="wotd-card" id="wotdBody"></div>';
    dot();
    $('#chipWord').addEventListener('click', () => {
      if ($('#motiv').dataset.open === 'word') { markSeen(); render(); }
    });
  }
  window.WordOfDay = { today, hash, wordFor, seen: seenToday };
  init();
})();
