/*
 * Geheimwort des Tages: pro Datum und Kurs deterministisch (gleich für alle Freunde, anderes Salz als js/wotd.js), aus dem Grundwortschatz
 * (A1–B1, Nomen/Adjektive/Verben, ein Wort ohne Artikel, 4–10 Buchstaben, bevorzugt mit Beispielsatz, der das Wort enthält).
 * Chip „🕵️“ in der Leiste im Tab Üben (js/motiv.js). Drei Hinweise nacheinander (Lückensatz, Anfangsbuchstabe, Bedeutung) → 4/3/2/1 Punkte,
 * „Aufgeben“ → 0. Ergebnis je Tag in state.stats.riddle[dayKey] = { ok, h, pts, w, t } (wird geräteübergreifend zusammengeführt, 60 Tage);
 * Kurz-Statistik (summary.riddle / riddleWeek, js/core/sync-glue.js) für „Friends today“. Das Wort wird nie an den Server geschickt.
 */
(function () {
  'use strict';
  const A = window.App, COURSE = window.COURSE, I18N = window.I18N, Conj = window.Conj;
  const { esc, $ } = A;
  const STR = I18N.dict({
    en: {
      title: 'Guess today’s secret word', chip: 'Riddle', letters: '{n} letters', hint: 'Hint', hint1: '💬 Example sentence', hint2: '🔤 First letter', hint3: '💡 Meaning',
      noEx: 'There is no example sentence for this word.', placeholder: 'Your guess', guess: 'Guess', giveUp: 'Give up', giveUpAsk: 'Give up and reveal the word? You get 0 points.',
      wrong: 'Not quite – try again!', wrongN: 'Wrong tries: {n}', pts: 'Points', ptsN: '+{n} points', solved: 'Solved!', gaveUp: 'Revealed – 0 points', hintsN: '{n} hints',
      noHints: 'no hints', add: '+ Add to my words', inDeck: '✓ in your deck', added: '✓ Added', listen: 'Listen', friends: 'Friends today',
      fSolved: 'solved', fGaveUp: 'gave up', fOpen: 'not yet', loading: 'Loading …', fail: 'Could not load the word. Check your connection.', again: 'Come back tomorrow for a new word.',
      next: 'Next hint:', week: 'This week', ptsShort: 'pts',
    },
    es: {
      title: 'Adivina la palabra secreta de hoy', chip: 'Enigma', letters: '{n} letras', hint: 'Pista', hint1: '💬 Frase de ejemplo', hint2: '🔤 Primera letra', hint3: '💡 Significado',
      noEx: 'Esta palabra no tiene frase de ejemplo.', placeholder: 'Tu respuesta', guess: 'Probar', giveUp: 'Rendirme', giveUpAsk: '¿Rendirte y ver la palabra? Obtienes 0 puntos.',
      wrong: 'No es esa – ¡prueba otra vez!', wrongN: 'Intentos fallidos: {n}', pts: 'Puntos', ptsN: '+{n} puntos', solved: '¡Resuelto!', gaveUp: 'Revelada – 0 puntos', hintsN: '{n} pistas',
      noHints: 'sin pistas', add: '+ Añadir a mis palabras', inDeck: '✓ ya en tu mazo', added: '✓ Añadida', listen: 'Escuchar', friends: 'Amigos hoy',
      fSolved: 'resuelto', fGaveUp: 'se rindió', fOpen: 'aún no', loading: 'Cargando …', fail: 'No se pudo cargar la palabra. Revisa tu conexión.', again: 'Vuelve mañana para una palabra nueva.',
      next: 'Siguiente pista:', week: 'Esta semana', ptsShort: 'pts',
    },
  });
  const f = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m));
  const POS_NAME = I18N.lang === 'es'
    ? { noun: 'sustantivo', verb: 'verbo', adj: 'adjetivo' } : { noun: 'noun', verb: 'verb', adj: 'adjective' };
  const POS_OK = new Set(['noun', 'adj', 'verb']);
  const LVL_OK = new Set(['A1', 'A2', 'B1']);
  const KEEP_DAYS = 60;
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* kein Speicher */ } return null; };
  const prog = (day) => { try { return JSON.parse(LS('conjuga:riddle:' + COURSE.id + ':' + day) || '{}'); } catch (e) { return {}; } };
  const saveProg = (day, p) => LS('conjuga:riddle:' + COURSE.id + ':' + day, JSON.stringify(p));

  // FNV-1a über „riddle|Datum|Kurs“ (anderes Salz als das Wort des Tages)
  function hash(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; h ^= h >>> 12;
    return h >>> 0;
  }
  const fold = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`´]/g, "'").replace(/œ/g, 'oe').replace(/æ/g, 'ae');
  const ART = /^(?:(?:el|la|los|las|un|una|unos|unas|o|a|os|as|um|uma|le|les|une|il|lo|gli|i|uno|the|an|to|der|die|das)\s+|l['’]|un['’]|d['’])/;
  const baseOf = (s) => fold(String(s).trim()).replace(/\s+/g, ' ').replace(ART, '').replace(/[^\p{L}]/gu, '');
  const LETTERS = /^[\p{L}]+$/u;
  // Wortform ohne Artikel (Original-Schreibweise)
  const bare = (es) => String(es || '').trim().replace(new RegExp(ART.source, 'i'), '');
  // Fundstelle der Wortform im Beispielsatz (akzent- und groß-/kleinschreibungsunabhängig, ganze Wörter)
  function gapIn(ex, word) {
    if (!ex) return null;
    const fe = Array.from(ex).map((ch) => fold(ch)[0] || ch).join(''), fw = fold(word);
    if (fe.length !== ex.length) return null;
    let from = 0;
    for (;;) {
      const i = fe.indexOf(fw, from);
      if (i < 0) return null;
      const before = ex[i - 1], after = ex[i + fw.length];
      if (!(before && /\p{L}/u.test(before)) && !(after && /\p{L}/u.test(after))) return { i, n: fw.length };
      from = i + 1;
    }
  }
  function candidates(list) {
    const out = [];
    for (const w of list) {
      if (!POS_OK.has(w.pos) || !LVL_OK.has(w.lvl) || !w.es) continue;
      const b = bare(w.es);
      if (!LETTERS.test(b) || b.length < 4 || b.length > 10) continue;
      out.push({ w, b, gap: !!gapIn(w.ex, b) });
    }
    return out;
  }
  function pickFrom(list, day) {
    const c = candidates(list);
    const pool = c.some((x) => x.gap) ? c.filter((x) => x.gap) : c;
    if (!pool.length) return null;
    const x = pool[hash('riddle|' + day + '|' + COURSE.id) % pool.length];
    return { ...x.w, _bare: x.b };
  }
  let cache = null;
  async function today() {
    const day = A.dayKey();
    if (!cache || cache.day !== day) { await A.needVocab(); cache = { day, w: pickFrom(window.VOCAB || [], day) }; }
    return cache.w;
  }

  // ——— Ergebnis speichern/lesen ———
  const result = (day) => (A.allStats().riddle || {})[day || A.dayKey()] || null;
  function saveResult(day, r) {
    const st = A.state.stats;
    st.riddle = st.riddle || {};
    st.riddle[day] = { ...r, t: Date.now() };
    const keys = Object.keys(st.riddle).sort();
    while (keys.length > KEEP_DAYS) delete st.riddle[keys.shift()];
    A.state.statsUpdated = Date.now();
    A.save();
  }
  const played = () => !!result();
  function dot() { const d = $('#chipRiddleDot'); if (d) d.classList.toggle('hidden', played()); }

  // ——— Anzeige ———
  const blanks = (n, first) => Array.from({ length: n }, (_, i) => (i === 0 && first ? first.toUpperCase() : '_')).join(' ');
  function gapText(w) {
    const g = gapIn(w.ex, w._bare);
    return g ? w.ex.slice(0, g.i) + '____' + w.ex.slice(g.i + g.n) : null;
  }
  function catOf(w) {
    const c = (window.VOCAB_CATS || []).find((x) => x.id === w.cat);
    return { icon: (c && c.icon) || w.icon || '📚', name: (c && c.en) || I18N.topic(w.topic || '') || '' };
  }
  async function friendsHtml() {
    const S = window.Social;
    if (!S || !window.Sync || !window.Sync.load()) return '';
    let list;
    try { list = await S.loadFriends(); } catch (e) { return ''; }
    const day = A.dayKey();
    const rows = (list || []).filter((x) => !x.me).map((x) => {
      const r = ((x.courses || {})[COURSE.id] || {}).riddle;
      const done = r && r.d === day;
      const st = done ? (r.ok ? `✅ ${esc(STR.fSolved)} · ${r.h ? esc(f(STR.hintsN, { n: r.h })) : esc(STR.noHints)}` : `🏳️ ${esc(STR.fGaveUp)}`) : `⏳ ${esc(STR.fOpen)}`;
      return `<li><span class="rd-who">${S.avatarHtml(x.user, x.display, x.avatar, 22)}<b>${esc(x.display)}</b></span><span class="rd-st${done ? '' : ' open'}">${st}</span></li>`;
    });
    return rows.length ? `<div class="rd-friends"><div class="rd-sub">${esc(STR.friends)}</div><ul>${rows.join('')}</ul></div>` : '';
  }

  async function render() {
    const box = $('#riddleBody');
    if (!box) return;
    box.innerHTML = `<p class="loading"><i class="spin"></i>${esc(STR.loading)}</p>`;
    let w;
    try { w = await today(); } catch (e) { w = null; }
    if (!w) { box.innerHTML = `<p class="hint">${esc(STR.fail)}</p>`; return; }
    const day = A.dayKey(), cat = catOf(w), n = w._bare.length;
    const res = result(day);
    const head = `<div class="wotd-top"><span class="wotd-tag">${esc(STR.title)}</span><span class="wotd-meta">${esc(STR.week)}: ${weekPts()} ${esc(STR.ptsShort)}</span></div>
      <div class="rd-cat"><span aria-hidden="true">${esc(cat.icon)}</span> <b>${esc(cat.name)}</b> · ${esc(POS_NAME[w.pos] || w.pos)}</div>`;
    if (res) { await renderDone(box, w, res, head); return; }
    const p = prog(day);
    let hints = p.h || 0, wrong = p.w || 0;
    const sentence = gapText(w);
    const parts = [];
    if (hints >= 1) parts.push(`<div class="rd-hint"><small>${esc(STR.hint1)}</small>${sentence ? `<div class="rd-ex" id="rdEx">${esc(sentence)}</div>` : `<div class="rd-ex">${esc(STR.noEx)}</div>`}</div>`);
    if (hints >= 2) parts.push(`<div class="rd-hint"><small>${esc(STR.hint2)}</small> <b>${esc(w._bare[0].toUpperCase())}</b></div>`);
    if (hints >= 3) parts.push(`<div class="rd-hint"><small>${esc(STR.hint3)}</small> <b>${esc(I18N.pick(w.de, w.en) || '')}</b></div>`);
    const keys = (Conj && Conj.ACCENT_KEYS) || [];
    box.innerHTML = `${head}
      <div class="rd-blanks" id="rdBlanks" aria-label="${esc(f(STR.letters, { n }))}">${esc(blanks(n, hints >= 2 ? w._bare[0] : ''))}<small>${esc(f(STR.letters, { n }))}</small></div>
      ${parts.join('')}
      <div class="rd-pts">${esc(STR.pts)}: <b>${4 - hints}</b></div>
      <form class="rd-form" id="rdForm" autocomplete="off"><input class="answer" id="rdInput" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${esc(STR.placeholder)}" aria-label="${esc(STR.placeholder)}">
        <button class="btn primary" type="submit">${esc(STR.guess)}</button></form>
      ${keys.length ? `<div class="accentbar" id="rdAccents">${keys.map((k) => `<button type="button">${esc(k)}</button>`).join('')}</div>` : ''}
      <div class="rd-msg" id="rdMsg" aria-live="polite">${wrong ? esc(f(STR.wrongN, { n: wrong })) : ''}</div>
      <div class="rd-actions">${hints < 3 ? `<button type="button" class="btn small" id="rdHint">${esc(STR.next)} ${esc([STR.hint1, STR.hint2, STR.hint3][hints])}</button>` : ''}<button type="button" class="btn small ghost" id="rdGive">${esc(STR.giveUp)}</button></div>`;
    if (window.Lookup && $('#rdEx')) window.Lookup.attach($('#rdEx'), {});
    const input = $('#rdInput');
    $('#rdAccents')?.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      e.preventDefault();
      const s = input.selectionStart ?? input.value.length, en = input.selectionEnd ?? input.value.length;
      input.value = input.value.slice(0, s) + b.textContent + input.value.slice(en);
      input.focus(); input.setSelectionRange(s + 1, s + 1);
    });
    $('#rdHint')?.addEventListener('click', () => { saveProg(day, { h: hints + 1, w: wrong }); render(); });
    $('#rdGive').addEventListener('click', () => {
      if (!confirm(STR.giveUpAsk)) return;
      saveResult(day, { ok: false, h: hints, pts: 0, w: wrong });
      dot(); render();
    });
    $('#rdForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const g = baseOf(input.value);
      if (!g) return;
      if (g === baseOf(w._bare)) {
        saveResult(day, { ok: true, h: hints, pts: 4 - hints, w: wrong });
        A.addActivity(1);
        dot(); render();
        return;
      }
      wrong++;
      saveProg(day, { h: hints, w: wrong });
      $('#rdMsg').textContent = `${STR.wrong} (${f(STR.wrongN, { n: wrong })})`;
      input.classList.remove('rd-shake'); void input.offsetWidth; input.classList.add('rd-shake');
      input.select();
    });
  }
  function weekPts() {
    const rd = A.allStats().riddle || {};
    let n = 0;
    for (let i = 0; i < 7; i++) n += (rd[A.dayKey(Date.now() - i * 864e5)] || {}).pts || 0;
    return n;
  }
  async function renderDone(box, w, res, head) {
    const V = window.Vocab;
    const have = () => !!(V && V.inDeck && V.inDeck(w));
    box.innerHTML = `${head}
      <div class="rd-result ${res.ok ? 'ok' : 'gave'}"><div class="rd-state">${esc(res.ok ? STR.solved : STR.gaveUp)}</div>
        <div class="wotd-word"><b>${esc(w.es)}</b><button type="button" class="wotd-say" aria-label="${esc(STR.listen)}">🔊</button></div>
        <div class="wotd-tr">${esc(I18N.pick(w.de, w.en) || '')}</div>
        ${w.ex ? `<div class="wotd-ex"><span class="wotd-ext">${esc(w.ex)}</span></div>` : ''}
        <div class="rd-pts big"><b>${esc(f(STR.ptsN, { n: res.pts || 0 }))}</b> · ${res.h ? esc(f(STR.hintsN, { n: res.h })) : esc(STR.noHints)}${res.w ? ` · ${esc(f(STR.wrongN, { n: res.w }))}` : ''}</div></div>
      <button type="button" class="btn small ${have() ? '' : 'primary'} wotd-add" ${have() ? 'disabled' : ''}>${esc(have() ? STR.inDeck : STR.add)}</button>
      <p class="hint">${esc(STR.again)}</p><div id="rdFriends"></div>`;
    if (window.Lookup) window.Lookup.attach(box.querySelector('.wotd-ext'), {});
    box.querySelector('.wotd-say').addEventListener('click', () => { if (window.Speech) window.Speech.speak(w.es, {}); });
    const add = box.querySelector('.wotd-add');
    add.addEventListener('click', () => {
      if (!V || !V.queue) return;
      V.queue(w);
      add.disabled = true; add.classList.remove('primary'); add.textContent = STR.added;
    });
    const html = await friendsHtml();
    const fb = $('#rdFriends');
    if (fb) fb.innerHTML = html;
  }

  function init() {
    const panel = $('#motivRiddle');
    if (!panel) return;
    panel.innerHTML = '<div class="wotd-card riddle-card" id="riddleBody"></div>';
    dot();
    $('#chipRiddle').addEventListener('click', () => { if ($('#motiv').dataset.open === 'riddle') render(); });
  }
  window.Riddle = { today, hash, baseOf, gapIn, result, played, pickFrom };
  init();
})();
