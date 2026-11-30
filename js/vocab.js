/*
 * Vokabeltrainer: Karteikarten mit Wischgesten, Spaced Repetition, Wörterliste, eigene Wörter.
 * Lernstand liegt in state.vocab (pro Gerät) und wird über App/Sync zusammengeführt.
 */
(function () {
  'use strict';
  const A = window.App;
  const { $, esc } = A;
  const MIN = 60e3, DAY = 864e5;

  const POS = { noun: 'Nomen', verb: 'Verb', adj: 'Adjektiv', adv: 'Adverb', prep: 'Präposition', conj: 'Konjunktion', pron: 'Pronomen', num: 'Zahl', phrase: 'Ausdruck', other: 'Sonstiges' };
  const POS_GROUPS = [
    ['noun', 'Nomen', ['noun']],
    ['verb', 'Verben', ['verb']],
    ['adj', 'Adjektive', ['adj']],
    ['adv', 'Adverbien', ['adv']],
    ['phrase', 'Ausdrücke', ['phrase']],
    ['small', 'Kleine Wörter', ['prep', 'conj', 'pron', 'num', 'other']],
  ];
  const POS_GROUP = Object.fromEntries(POS_GROUPS.map(([id, , list]) => [id, list]));
  const LEVELS = ['A1', 'A2', 'B1'];
  const CUSTOM_TOPIC = 'Eigene Wörter';
  const STATUS = { new: 'Neu', learning: 'Lernen', known: 'Gelernt', mastered: 'Kann ich sehr gut', deleted: 'Gelöscht' };

  // ——— Zustand ———
  function vs() {
    const st = A.state;
    st.vocab = st.vocab || {};
    st.vocab.items = st.vocab.items || {};
    st.vocab.custom = st.vocab.custom || {};
    return st.vocab;
  }
  function VS() {
    const s = A.S();
    s.vocab = Object.assign({ dir: 'es-de', newPerDay: 15, pos: [], lvl: [], topics: [], autoSpeak: false }, s.vocab || {});
    return s.vocab;
  }

  // Lernstand aller Geräte: pro Wort gewinnt der zuletzt geänderte Eintrag
  let mergedItems = null, mergedCustom = null, WORDS = null, BY_ID = null;
  function invalidate() { mergedItems = null; mergedCustom = null; WORDS = null; BY_ID = null; }
  function slices() {
    return [vs(), ...Object.values(A.state.others || {}).map((d) => d && d.vocab).filter(Boolean)];
  }
  function allItems() {
    if (mergedItems) return mergedItems;
    const resetAt = A.state.vocabResetAt || 0;
    const m = {};
    for (const sl of slices()) {
      for (const [id, it] of Object.entries(sl.items || {})) {
        if (!it || (it.t || 0) < resetAt) continue;
        if (!m[id] || (it.t || 0) > (m[id].t || 0)) m[id] = it;
      }
    }
    for (const id of Object.keys(m)) if (m[id].nw) delete m[id]; // „wieder neu“
    return (mergedItems = m);
  }
  function allCustom() {
    if (mergedCustom) return mergedCustom;
    const m = {};
    for (const sl of slices()) {
      for (const [id, w] of Object.entries(sl.custom || {})) {
        if (!m[id] || (w.t || 0) > (m[id].t || 0)) m[id] = w;
      }
    }
    for (const id of Object.keys(m)) if (m[id].del) delete m[id];
    return (mergedCustom = m);
  }

  // Wortliste: mitgelieferte Daten + eigene Wörter; Rang innerhalb des Themas für die Reihenfolge
  function words() {
    if (WORDS) return WORDS;
    const base = (window.VOCAB || []).map((w) => ({ ...w }));
    const custom = Object.entries(allCustom()).map(([id, w]) => ({ ...w, id: 'c:' + id, topic: CUSTOM_TOPIC, lvl: w.lvl || 'A1', custom: true }));
    WORDS = base.concat(custom);
    const rank = {};
    for (const w of WORDS) { rank[w.topic] = (rank[w.topic] || 0) + 1; w.rank = rank[w.topic]; }
    BY_ID = Object.fromEntries(WORDS.map((w) => [w.id, w]));
    return WORDS;
  }
  const byId = (id) => (words(), BY_ID[id]);
  function topics() {
    const seen = [];
    for (const w of words()) if (!seen.includes(w.topic)) seen.push(w.topic);
    return seen;
  }

  function statusOf(it) {
    if (!it) return 'new';
    if (it.del) return 'deleted';
    if (it.iv === 0) return 'learning';
    if (it.iv >= 90) return 'mastered';
    return 'known';
  }

  function matches(w, f) {
    if (f.pos.length && !f.pos.some((g) => (POS_GROUP[g] || []).includes(w.pos))) return false;
    if (f.lvl.length && !w.custom && !f.lvl.includes(w.lvl)) return false;
    if (f.topics.length && !f.topics.includes(w.topic)) return false;
    return true;
  }

  // ——— Hilfen ———
  const dayAt = (iv) => A.startOfDay(Date.now() + iv * DAY) + 4 * 3600e3;
  function articleHtml(es) {
    return esc(es).replace(/^(el\/la|los\/las|el|la|los|las)\s/i, (m, art) => {
      const a = art.toLowerCase();
      const cls = a.includes('/') ? 'mf' : a === 'el' || a === 'los' ? 'm' : 'f';
      return `<span class="art ${cls}">${art}</span> `;
    });
  }
  function speakText(es) {
    return es
      .replace(/^el\/la\s/i, 'el ')
      .replace(/(\w+)o\/a\b/g, '$1o')
      .replace(/\/\w+\b/g, '')
      .split(/\s+\/\s+|,\s+/)[0];
  }
  let voice = null;
  function pickVoice() {
    if (!('speechSynthesis' in window)) return;
    const vs = speechSynthesis.getVoices();
    voice = vs.find((v) => v.lang === 'es-ES' && /Mónica|Monica|Jorge|Google/.test(v.name)) || vs.find((v) => v.lang === 'es-ES') || vs.find((v) => v.lang.startsWith('es')) || null;
  }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function speak(es) {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(speakText(es));
    u.lang = 'es-ES';
    if (voice) u.voice = voice;
    u.rate = 0.92;
    speechSynthesis.speak(u);
  }

  // ═════════════════ LERNEN ═════════════════
  let mode = 'learn'; // 'learn' | 'list'
  let deck = [];      // [{ id, kind: 'due'|'new'|'again', dir }]
  let newPool = [];   // noch nicht gezeigte neue Wörter (gefiltert, sortiert)
  let newLeft = 0;
  let extraNew = 0;
  let history = [];   // Rückgängig-Stapel
  let flipped = false;
  let built = false;
  let sessionCount = 0;

  function cardDir() {
    const d = VS().dir;
    return d === 'mixed' ? (Math.random() < 0.5 ? 'es-de' : 'de-es') : d;
  }

  function buildDeck() {
    const f = VS(), now = Date.now(), items = allItems(), today = A.startOfDay();
    let newToday = 0;
    for (const it of Object.values(items)) if ((it.f || 0) >= today && !it.sk) newToday++;
    const due = [], neu = [];
    for (const w of words()) {
      if (!matches(w, f)) continue;
      const it = items[w.id];
      if (!it) neu.push(w);
      else if (!it.del && it.due <= now) due.push({ w, due: it.due, iv: it.iv });
    }
    due.sort((a, b) => a.due - b.due);
    const li = (w) => (w.custom ? -1 : LEVELS.indexOf(w.lvl));
    neu.sort((a, b) => li(a) - li(b) || a.rank - b.rank);
    newLeft = Math.max(0, f.newPerDay + extraNew - newToday);
    newPool = neu;
    deck = due.map((d) => ({ id: d.w.id, kind: d.iv === 0 ? 'again' : 'due', dir: cardDir() }));
    // neue Wörter nach und nach unter die Wiederholungen mischen
    const fresh = newPool.splice(0, newLeft).map((w) => ({ id: w.id, kind: 'new', dir: cardDir() }));
    fresh.forEach((c, i) => deck.splice(Math.min(deck.length, (i + 1) * 3), 0, c));
    flipped = false;
    built = true;
  }

  function topUpNew() {
    // „sehr gut“/„löschen“ bei neuen Wörtern verbraucht kein Tageskontingent → nächstes nachziehen
    const items = allItems();
    while (newPool.length) {
      const w = newPool.shift();
      if (!items[w.id] && !deck.some((c) => c.id === w.id)) { deck.push({ id: w.id, kind: 'new', dir: cardDir() }); return; }
    }
  }

  function rate(action) {
    const card = deck[0];
    if (!card) return;
    const now = Date.now();
    const prev = allItems()[card.id];
    const own = vs().items[card.id];
    const first = !prev;
    const it = prev ? { ...prev } : { r: 0, w: 0, f: now };
    delete it.nw;
    switch (action) {
      case 'again':
        it.w = (it.w || 0) + 1; it.iv = 0; it.due = now + MIN; delete it.del;
        break;
      case 'know':
        it.r = (it.r || 0) + 1; delete it.del;
        it.iv = first ? 4 : prev.iv === 0 ? 1 : prev.due <= now + MIN ? Math.min(365, Math.max(2, Math.round(prev.iv * 2.5))) : prev.iv;
        it.due = dayAt(it.iv);
        break;
      case 'master':
        it.r = (it.r || 0) + 1; delete it.del;
        it.iv = Math.min(730, Math.max(180, (prev && prev.iv ? prev.iv : 0) * 4));
        it.due = dayAt(it.iv);
        if (first) it.sk = 1;
        break;
      case 'delete':
        it.del = true;
        if (first) it.sk = 1;
        break;
    }
    it.t = now;
    const deckBefore = deck.slice();
    vs().items[card.id] = it;
    A.state.statsUpdated = now;
    mergedItems = null;
    deck.shift();
    if (action === 'again') deck.splice(Math.min(deck.length, 3), 0, { id: card.id, kind: 'again', dir: card.dir });
    if (card.kind === 'new' && (action === 'master' || action === 'delete')) topUpNew();
    const counted = action !== 'delete';
    if (counted) { A.addActivity(1); sessionCount++; }
    history.push({ id: card.id, own, deckBefore, counted, action });
    if (history.length > 50) history.shift();
    A.save();
    flipped = false;
    if (action === 'delete') toast('Gelöscht', true);
  }

  function undo() {
    const h = history.pop();
    if (!h) return;
    const now = Date.now();
    // Mit neuem Zeitstempel wiederherstellen, damit der Stand auch per Sync gewinnt
    vs().items[h.id] = h.own ? { ...h.own, t: now } : { nw: 1, t: now };
    mergedItems = null;
    deck = h.deckBefore;
    if (h.counted) { A.addActivity(-1); sessionCount--; }
    A.state.statsUpdated = now;
    A.save();
    flipped = false;
    hideToast();
    renderLearn();
  }

  // ——— Toast ———
  let toastTimer = null;
  function toast(text, withUndo) {
    let el = $('#vtoast');
    if (!el) { el = document.createElement('div'); el.id = 'vtoast'; el.className = 'vtoast'; document.body.appendChild(el); }
    el.innerHTML = `<span>${esc(text)}</span>${withUndo ? '<button id="vtoastUndo">Rückgängig</button>' : ''}`;
    el.classList.add('show');
    const b = $('#vtoastUndo');
    if (b) b.addEventListener('click', undo);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 4000);
  }
  function hideToast() { const el = $('#vtoast'); if (el) el.classList.remove('show'); }

  // ——— Darstellung ———
  function filterSummary() {
    const f = VS();
    const pos = f.pos.length ? f.pos.map((p) => POS_GROUPS.find((g) => g[0] === p)[1]).join(', ') : 'Alle Wortarten';
    const lvl = f.lvl.length ? f.lvl.join(', ') : 'A1–B1';
    const tp = f.topics.length ? (f.topics.length === 1 ? f.topics[0] : `${f.topics.length} Themen`) : 'alle Themen';
    const dir = { 'es-de': 'ES → DE', 'de-es': 'DE → ES', mixed: 'gemischt' }[f.dir];
    return `${pos} · ${lvl} · ${tp} · ${dir}`;
  }

  function cardHtml(card, isTop) {
    const w = byId(card.id);
    if (!w) return '';
    const esFirst = card.dir === 'es-de';
    const prompt = esFirst ? articleHtml(w.es) : esc(w.de);
    const answer = esFirst ? esc(w.de) : articleHtml(w.es);
    const tags = [POS[w.pos] || '', w.g ? { m: 'm', f: 'f', mf: 'm/f' }[w.g] : '', w.lvl && !w.custom ? w.lvl : '', w.topic].filter(Boolean);
    const badge = { new: 'Neu', due: 'Wiederholung', again: 'Nochmal' }[card.kind];
    const isVerb = w.pos === 'verb' && A.hasVerb(w.es);
    return `<div class="vcard ${isTop ? 'top' : 'under'} ${isTop && flipped ? 'flipped' : ''}" ${isTop ? 'id="vcard"' : ''}>
      <div class="ov ov-left">NOCHMAL</div><div class="ov ov-right">KANN ICH</div>
      <div class="ov ov-up">SEHR GUT</div><div class="ov ov-down">LÖSCHEN</div>
      <div class="vc-head"><span class="vc-tags">${tags.map(esc).join(' · ')}</span><span class="qbadge ${card.kind === 'due' ? 'review' : card.kind}">${badge}</span></div>
      <div class="vc-main">
        <div class="vc-dir">${esFirst ? 'Spanisch' : 'Deutsch'}</div>
        <div class="vc-prompt">${prompt}</div>
        <div class="vc-answer">
          <div class="vc-dir">${esFirst ? 'Deutsch' : 'Spanisch'}</div>
          <div class="vc-translation">${answer}</div>
          ${w.ex ? `<div class="vc-ex"><div>${esc(w.ex)}</div><div class="de">${esc(w.exDe || '')}</div></div>` : ''}
          ${w.note ? `<div class="vc-note">💡 ${esc(w.note)}</div>` : ''}
          ${isVerb ? `<button class="vc-link" data-act="conj">Konjugation ansehen ›</button>` : ''}
        </div>
      </div>
      <div class="vc-foot">
        <button class="vc-speak" data-act="speak" aria-label="Aussprechen">🔊</button>
        <span class="vc-hint">${isTop && !flipped ? 'Tippen zum Aufdecken' : ''}</span>
      </div>
    </div>`;
  }

  function renderLearn() {
    const root = $('#vocabBody');
    if (!built) buildDeck();
    const items = allItems();
    const dueCount = deck.filter((c) => c.kind !== 'new').length;
    const newCount = deck.filter((c) => c.kind === 'new').length;
    let h = `<button class="vfilter" id="vFilterBtn">${esc(filterSummary())} <span>Ändern</span></button>`;
    if (!deck.length) {
      const f = VS();
      let next = Infinity;
      for (const w of words()) { const it = items[w.id]; if (it && !it.del && matches(w, f)) next = Math.min(next, it.due); }
      const anyNew = words().some((w) => matches(w, f) && !items[w.id]);
      h += `<div class="card vdone">
        <div class="quiz-tense">Vokabeln</div>
        <div class="quiz-verb">${sessionCount ? 'Super gemacht! 🎉' : 'Alles erledigt 🎉'}</div>
        <p class="quiz-de">${sessionCount ? `${sessionCount} Karten in dieser Runde. ` : ''}Für heute ist nichts mehr fällig.${next < Infinity ? ` Nächste Wiederholung ${A.inTime(next)}.` : ''}</p>
        <div class="done-actions">
          ${anyNew ? '<button class="btn primary" id="vMoreNew">10 weitere neue Wörter</button>' : '<p class="hint">In dieser Auswahl gibt es keine neuen Wörter mehr.</p>'}
          ${history.length ? '<button class="btn" id="vUndo">↶ Letzte Karte zurück</button>' : ''}
        </div>
      </div>`;
      root.innerHTML = h;
      on('vFilterBtn', openSettings);
      on('vMoreNew', () => { extraNew += 10; built = false; renderLearn(); });
      on('vUndo', undo);
      return;
    }
    h += `<div class="vinfo"><span>${dueCount} Wiederholung${dueCount === 1 ? '' : 'en'} · ${newCount} neu</span>
      <button class="vundo" id="vUndo" ${history.length ? '' : 'disabled'} aria-label="Rückgängig">↶</button></div>
      <div class="vstage" id="vstage">${deck[1] ? cardHtml(deck[1], false) : ''}${cardHtml(deck[0], true)}</div>
      <div class="vactions">
        <button class="va va-left" data-rate="again"><b>←</b>Kann ich nicht</button>
        <button class="va va-down" data-rate="delete"><b>↓</b>Löschen</button>
        <button class="va va-up" data-rate="master"><b>↑</b>Sehr gut</button>
        <button class="va va-right" data-rate="know"><b>→</b>Kann ich</button>
      </div>`;
    root.innerHTML = h;
    on('vFilterBtn', openSettings);
    on('vUndo', undo);
    root.querySelectorAll('[data-rate]').forEach((b) => b.addEventListener('click', () => fling({ again: 'left', know: 'right', master: 'up', delete: 'down' }[b.dataset.rate])));
    const el = $('#vcard');
    attachSwipe(el);
    el.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]');
      if (!act) return;
      e.stopPropagation();
      const w = byId(deck[0].id);
      if (act.dataset.act === 'speak') speak(w.es);
      if (act.dataset.act === 'conj') A.openVerb(w.es, 'vocab');
    });
    const card = deck[0];
    if (VS().autoSpeak && card.dir === 'es-de') speak(byId(card.id).es);
  }

  function flip() {
    const el = $('#vcard');
    if (!el) return;
    flipped = !flipped;
    el.classList.toggle('flipped', flipped);
    const hint = el.querySelector('.vc-hint');
    if (hint) hint.textContent = '';
    const card = deck[0];
    if (flipped && VS().autoSpeak && card.dir === 'de-es') speak(byId(card.id).es);
  }

  // ——— Wischen ———
  const DIRS = { left: 'again', right: 'know', up: 'master', down: 'delete' };
  function overlay(el, dx, dy) {
    const ax = Math.abs(dx), ay = Math.abs(dy);
    const set = (cls, v) => { const o = el.querySelector('.ov-' + cls); if (o) o.style.opacity = v; };
    ['left', 'right', 'up', 'down'].forEach((d) => set(d, 0));
    if (ax > ay) set(dx > 0 ? 'right' : 'left', Math.min(1, ax / 90));
    else set(dy < 0 ? 'up' : 'down', Math.min(1, ay / 90));
  }
  function attachSwipe(el) {
    let sx = 0, sy = 0, dx = 0, dy = 0, t0 = 0, pid = null, active = false;
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      active = true; pid = e.pointerId; sx = e.clientX; sy = e.clientY; dx = dy = 0; t0 = Date.now();
      el.setPointerCapture(pid);
      el.style.transition = 'none';
    });
    el.addEventListener('pointermove', (e) => {
      if (!active || e.pointerId !== pid) return;
      dx = e.clientX - sx; dy = e.clientY - sy;
      el.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx * 0.05}deg)`;
      overlay(el, dx, dy);
    });
    const end = () => {
      if (!active) return;
      active = false;
      const dt = Math.max(1, Date.now() - t0);
      const ax = Math.abs(dx), ay = Math.abs(dy);
      if (ax < 8 && ay < 8) { reset(el); flip(); return; }
      let dir = null;
      if (ax > ay && (ax > 100 || (ax > 40 && ax / dt > 0.5))) dir = dx > 0 ? 'right' : 'left';
      else if (ay >= ax && (ay > 100 || (ay > 40 && ay / dt > 0.5))) dir = dy < 0 ? 'up' : 'down';
      if (dir) fling(dir, dx, dy); else reset(el);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', () => { active = false; reset(el); });
  }
  function reset(el) {
    el.style.transition = 'transform .25s cubic-bezier(.2,.9,.3,1.2)';
    el.style.transform = '';
    overlay(el, 0, 0);
  }
  let flinging = false;
  function fling(dir, dx = 0, dy = 0) {
    const el = $('#vcard');
    if (!el || flinging || !deck.length) return;
    flinging = true;
    const W = window.innerWidth, H = window.innerHeight;
    const tx = dir === 'left' ? -W * 1.3 : dir === 'right' ? W * 1.3 : dx;
    const ty = dir === 'up' ? -H : dir === 'down' ? H : dy;
    overlay(el, dir === 'left' ? -100 : dir === 'right' ? 100 : 0, dir === 'up' ? -100 : dir === 'down' ? 100 : 0);
    el.style.transition = 'transform .28s ease-in, opacity .28s ease-in';
    el.style.transform = `translate(${tx}px, ${ty}px) rotate(${(dir === 'left' ? -1 : dir === 'right' ? 1 : 0) * 18}deg)`;
    el.style.opacity = '0';
    setTimeout(() => { flinging = false; rate(DIRS[dir]); renderLearn(); }, 230);
  }

  // Tastatur (Mac): Pfeiltasten, Leertaste, Cmd/Ctrl+Z
  document.addEventListener('keydown', (e) => {
    if (A.currentTab() !== 'vocab' || mode !== 'learn' || $('#vsheet') && !$('#vsheet').classList.contains('hidden')) return;
    if (e.target.matches('input, textarea, select')) return;
    const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key];
    if (k) { e.preventDefault(); fling(k); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
    else if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); undo(); }
  });

  // ═════════════════ WÖRTERLISTE ═════════════════
  let listQ = '', listStatus = 'all', listLimit = 200;
  function renderList() {
    const root = $('#vocabBody');
    const f = VS(), items = allItems();
    const q = A.strip(listQ.trim().toLowerCase());
    const all = words().filter((w) => matches(w, f));
    const counts = { all: all.length, new: 0, learning: 0, known: 0, mastered: 0, deleted: 0 };
    for (const w of all) counts[statusOf(items[w.id])]++;
    let list = all.filter((w) => listStatus === 'all' ? statusOf(items[w.id]) !== 'deleted' : statusOf(items[w.id]) === listStatus);
    if (q) {
      const core = (s) => A.strip(s.toLowerCase()).replace(/^(el\/la|los\/las|el|la|los|las)\s+/, '');
      const score = (w) => {
        const e = core(w.es), d = A.strip(w.de.toLowerCase()).replace(/^(der|die|das)\s+/, '');
        if (e === q || d === q) return 0;
        if (e.startsWith(q) || d.startsWith(q)) return 1;
        if (e.includes(q) || d.includes(q)) return 2;
        return 9;
      };
      list = list.map((w) => [score(w), w]).filter(([sc]) => sc < 9).sort((a, b) => a[0] - b[0]).map(([, w]) => w);
    }
    let h = `<button class="vfilter" id="vFilterBtn">${esc(filterSummary())} <span>Ändern</span></button>
      <input class="search" id="vSearch" type="search" placeholder="Suchen (spanisch oder deutsch)" value="${esc(listQ)}" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false">
      <div class="chips scroll" id="vStatus">${[['all', 'Alle'], ['new', 'Neu'], ['learning', 'Lernen'], ['known', 'Gelernt'], ['mastered', 'Sehr gut'], ['deleted', 'Gelöscht']]
        .map(([v, l]) => `<button class="chip ${listStatus === v ? 'on' : ''}" data-status="${v}">${l} <span class="cnt">${v === 'all' ? all.length - counts.deleted : counts[v]}</span></button>`).join('')}</div>
      <div class="vlist-actions">
        <button class="btn small" id="vAdd">＋ Eigenes Wort</button>
        ${counts.new && (listStatus === 'all' || listStatus === 'new') && !q ? `<button class="btn small ghost" id="vBulk">Alle ${counts.new} neuen als „sehr gut“</button>` : ''}
      </div>`;
    h += '<ul class="verb-list vlist">';
    list.slice(0, listLimit).forEach((w) => {
      const it = items[w.id], s = statusOf(it);
      const when = it && !it.del ? (s === 'learning' ? 'gleich' : A.inTime(it.due).replace(/^in /, '')) : '';
      h += `<li data-id="${esc(w.id)}"><div class="main"><div class="inf">${articleHtml(w.es)}</div><div class="de">${esc(w.de)}</div></div>
        <span class="vstatus s-${s}">${s === 'known' || s === 'mastered' ? esc(when) : esc(STATUS[s])}</span></li>`;
    });
    if (!list.length) h += '<div class="empty">Keine Wörter gefunden.</div>';
    h += '</ul>';
    if (list.length > listLimit) h += `<button class="btn block" id="vMore">Weitere ${Math.min(200, list.length - listLimit)} anzeigen (${list.length - listLimit} übrig)</button>`;
    root.innerHTML = h;
    on('vFilterBtn', openSettings);
    on('vAdd', () => openEditor(null));
    on('vMore', () => { listLimit += 200; renderList(); });
    on('vBulk', () => {
      const ids = all.filter((w) => !items[w.id]).map((w) => w.id);
      if (!confirm(`${ids.length} neue Wörter als „kann ich sehr gut“ markieren? Sie kommen dann erst in etwa 6 Monaten zur Wiederholung.`)) return;
      const now = Date.now();
      for (const id of ids) vs().items[id] = { r: 1, w: 0, f: now, sk: 1, iv: 180, due: dayAt(180), t: now };
      A.state.statsUpdated = now;
      mergedItems = null; built = false;
      A.save();
      renderList();
    });
    const s = $('#vSearch');
    s.addEventListener('input', () => { listQ = s.value; listLimit = 200; const pos = s.selectionStart; renderList(); const n = $('#vSearch'); n.focus(); n.setSelectionRange(pos, pos); });
    root.querySelectorAll('[data-status]').forEach((b) => b.addEventListener('click', () => { listStatus = b.dataset.status; listLimit = 200; renderList(); }));
    root.querySelector('.vlist').addEventListener('click', (e) => {
      const li = e.target.closest('li[data-id]');
      if (li) openWord(li.dataset.id);
    });
  }

  // ═════════════════ SHEETS ═════════════════
  function sheet(title, bodyHtml, onReady) {
    let bd = $('#vsheetBackdrop');
    if (!bd) {
      bd = document.createElement('div'); bd.id = 'vsheetBackdrop'; bd.className = 'sheet-backdrop hidden';
      const sh = document.createElement('div'); sh.id = 'vsheet'; sh.className = 'sheet hidden'; sh.setAttribute('role', 'dialog');
      document.body.append(bd, sh);
      bd.addEventListener('click', closeSheet);
    }
    const sh = $('#vsheet');
    sh.innerHTML = `<div class="sheet-grip"></div><div class="sheet-head"><h2>${esc(title)}</h2><button class="btn primary small" id="vSheetDone">Fertig</button></div><div class="sheet-body">${bodyHtml}</div>`;
    sh.classList.remove('hidden'); bd.classList.remove('hidden');
    $('#vSheetDone').addEventListener('click', closeSheet);
    if (onReady) onReady(sh);
  }
  let onSheetClose = null;
  function closeSheet() {
    $('#vsheet').classList.add('hidden');
    $('#vsheetBackdrop').classList.add('hidden');
    const cb = onSheetClose; onSheetClose = null;
    if (cb) cb();
  }

  // ——— Einstellungen ———
  function openSettings() {
    const before = JSON.stringify(VS());
    onSheetClose = () => {
      A.save();
      if (JSON.stringify(VS()) !== before) { built = false; listLimit = 200; }
      render();
    };
    const draw = (sh) => {
      const f = VS();
      const chips = (list, sel, key) => list.map(([v, l]) => `<button class="chip ${sel.includes(v) ? 'on' : ''}" data-${key}="${esc(v)}">${esc(l)}</button>`).join('');
      const seg = (opts, val, key) => opts.map(([v, l]) => `<button class="${val === v ? 'on' : ''}" data-${key}="${v}">${l}</button>`).join('');
      sh.querySelector('.sheet-body').innerHTML = `
        <h3>Abfragerichtung</h3>
        <div class="segmented">${seg([['es-de', 'ES → DE'], ['de-es', 'DE → ES'], ['mixed', 'Gemischt']], f.dir, 'dir')}</div>
        <h3>Neue Wörter pro Tag</h3>
        <div class="segmented">${seg([[5, '5'], [10, '10'], [15, '15'], [20, '20'], [30, '30'], [50, '50']], f.newPerDay, 'new')}</div>
        <p class="hint">„Sehr gut“ und „Löschen“ bei neuen Wörtern zählen nicht mit – so kannst du Bekanntes schnell aussortieren.</p>
        <h3>Wortarten <span class="quick"><button data-clear="pos">Alle</button></span></h3>
        <div class="chips wrap">${chips(POS_GROUPS.map(([v, l]) => [v, l]), f.pos, 'pos')}</div>
        <h3>Niveau <span class="quick"><button data-clear="lvl">Alle</button></span></h3>
        <div class="chips wrap">${chips(LEVELS.map((l) => [l, l]), f.lvl, 'lvl')}</div>
        <h3>Themen <span class="quick"><button data-clear="topics">Alle</button></span></h3>
        <div class="chips wrap">${chips(topics().map((t) => [t, t]), f.topics, 'topic')}</div>
        <p class="hint">Nichts ausgewählt = alles. ${words().filter((w) => matches(w, f)).length} Wörter in deiner Auswahl.</p>
        <h3>Aussprache</h3>
        <div class="segmented">${seg([['off', 'Nur auf Tippen'], ['on', 'Automatisch']], f.autoSpeak ? 'on' : 'off', 'speak')}</div>
        <h3>Lernstand</h3>
        <button class="danger" id="vReset">Vokabel-Lernstand zurücksetzen</button>`;
      const body = sh.querySelector('.sheet-body');
      const tog = (arr, v) => { const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); };
      body.querySelectorAll('[data-dir]').forEach((b) => b.onclick = () => { f.dir = b.dataset.dir; draw(sh); });
      body.querySelectorAll('[data-new]').forEach((b) => b.onclick = () => { f.newPerDay = +b.dataset.new; draw(sh); });
      body.querySelectorAll('[data-pos]').forEach((b) => b.onclick = () => { tog(f.pos, b.dataset.pos); draw(sh); });
      body.querySelectorAll('[data-lvl]').forEach((b) => b.onclick = () => { tog(f.lvl, b.dataset.lvl); draw(sh); });
      body.querySelectorAll('[data-topic]').forEach((b) => b.onclick = () => { tog(f.topics, b.dataset.topic); draw(sh); });
      body.querySelectorAll('[data-clear]').forEach((b) => b.onclick = () => { f[b.dataset.clear] = []; draw(sh); });
      body.querySelectorAll('[data-speak]').forEach((b) => b.onclick = () => { f.autoSpeak = b.dataset.speak === 'on'; draw(sh); });
      $('#vReset').onclick = () => {
        if (!confirm('Gesamten Vokabel-Lernstand löschen (auf allen verbundenen Geräten)? Eigene Wörter bleiben erhalten.')) return;
        const now = Date.now();
        A.state.vocabResetAt = now;
        vs().items = {};
        A.state.statsUpdated = now;
        history = []; built = false; invalidate();
        A.save();
        closeSheet();
      };
    };
    sheet('Vokabeln', '', draw);
  }

  // ——— Wort-Details ———
  function openWord(id) {
    const w = byId(id);
    if (!w) return;
    const it = allItems()[id];
    const s = statusOf(it);
    const isVerb = w.pos === 'verb' && A.hasVerb(w.es);
    const info = !it ? 'Noch nicht gelernt'
      : s === 'deleted' ? 'Gelöscht – wird nicht abgefragt'
      : s === 'learning' ? 'Wird gerade gelernt'
      : `Nächste Wiederholung ${A.inTime(it.due)} · Abstand ${it.iv} Tage`;
    sheet(w.es, `
      <div class="vword">
        <div class="vc-tags">${[POS[w.pos], w.g ? { m: 'maskulin', f: 'feminin', mf: 'maskulin/feminin' }[w.g] : '', w.custom ? '' : w.lvl, w.topic].filter(Boolean).map(esc).join(' · ')}</div>
        <div class="vword-es">${articleHtml(w.es)} <button class="vc-speak" id="vwSpeak">🔊</button></div>
        <div class="vword-de">${esc(w.de)}</div>
        ${w.ex ? `<div class="vc-ex"><div>${esc(w.ex)}</div><div class="de">${esc(w.exDe || '')}</div></div>` : ''}
        ${w.note ? `<div class="vc-note">💡 ${esc(w.note)}</div>` : ''}
        <p class="hint">${esc(info)}${it && it.r + it.w ? ` · ${it.r || 0}× gewusst, ${it.w || 0}× nicht` : ''}</p>
        ${isVerb ? '<button class="btn block" id="vwConj">Konjugation ansehen</button>' : ''}
        <div class="vword-actions">
          <button class="btn" data-set="again">Neu lernen</button>
          <button class="btn" data-set="know">Kann ich</button>
          <button class="btn" data-set="master">Sehr gut</button>
          ${s === 'deleted' ? '<button class="btn" data-set="restore">Wiederherstellen</button>' : '<button class="btn" data-set="delete">Löschen</button>'}
        </div>
        ${w.custom ? `<div class="vword-actions"><button class="btn ghost" id="vwEdit">Bearbeiten</button><button class="btn ghost danger-text" id="vwRemove">Wort entfernen</button></div>` : ''}
      </div>`, (sh) => {
      onSheetClose = () => render();
      sh.querySelector('#vwSpeak').onclick = () => speak(w.es);
      const c = sh.querySelector('#vwConj');
      if (c) c.onclick = () => { closeSheet(); A.openVerb(w.es, 'vocab'); };
      sh.querySelectorAll('[data-set]').forEach((b) => b.onclick = () => { setWord(id, b.dataset.set); closeSheet(); });
      const ed = sh.querySelector('#vwEdit');
      if (ed) ed.onclick = () => { closeSheet(); openEditor(id.slice(2)); };
      const rm = sh.querySelector('#vwRemove');
      if (rm) rm.onclick = () => {
        if (!confirm('Dieses eigene Wort endgültig entfernen?')) return;
        vs().custom[id.slice(2)] = { del: true, t: Date.now() };
        A.state.statsUpdated = Date.now();
        invalidate(); built = false; A.save(); closeSheet();
      };
    });
  }

  function setWord(id, action) {
    const now = Date.now();
    const prev = allItems()[id];
    let it;
    if (action === 'again') it = { r: prev?.r || 0, w: prev?.w || 0, f: prev?.f || now, iv: 0, due: now, t: now };
    else if (action === 'know') it = { ...(prev || { r: 0, w: 0, f: now }), iv: Math.max(4, prev?.iv && prev.iv < 90 ? prev.iv : 4), t: now };
    else if (action === 'master') it = { ...(prev || { r: 0, w: 0, f: now, sk: 1 }), iv: 180, t: now };
    else if (action === 'delete') it = { ...(prev || { r: 0, w: 0, f: now, sk: 1 }), del: true, t: now };
    else if (action === 'restore') it = prev ? { ...prev, del: undefined, t: now } : { nw: 1, t: now };
    if (it.iv != null && action !== 'again') it.due = dayAt(it.iv);
    if (action !== 'delete') delete it.del;
    delete it.nw;
    if (action === 'restore' && !prev) it.nw = 1;
    vs().items[id] = it;
    A.state.statsUpdated = now;
    mergedItems = null; built = false;
    A.save();
  }

  // ——— Eigene Wörter ———
  function openEditor(cid) {
    const w = cid ? allCustom()[cid] : null;
    const opts = Object.entries(POS).map(([v, l]) => `<option value="${v}" ${w && w.pos === v ? 'selected' : ''}>${l}</option>`).join('');
    const field = (id, label, val, ph) => `<label class="vfield"><span>${label}</span><input class="search" id="${id}" value="${esc(val || '')}" placeholder="${esc(ph || '')}" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"></label>`;
    sheet(cid ? 'Wort bearbeiten' : 'Eigenes Wort', `
      ${field('cEs', 'Spanisch', w?.es, 'z. B. la playa')}
      ${field('cDe', 'Deutsch', w?.de, 'z. B. der Strand')}
      <label class="vfield"><span>Wortart</span><select class="search" id="cPos">${opts}</select></label>
      <label class="vfield"><span>Genus (bei Nomen)</span><select class="search" id="cG">
        <option value="">–</option><option value="m" ${w?.g === 'm' ? 'selected' : ''}>maskulin</option><option value="f" ${w?.g === 'f' ? 'selected' : ''}>feminin</option><option value="mf" ${w?.g === 'mf' ? 'selected' : ''}>beides</option></select></label>
      ${field('cEx', 'Beispielsatz (optional)', w?.ex, 'z. B. Vamos a la playa.')}
      ${field('cExDe', 'Übersetzung des Beispiels (optional)', w?.exDe, '')}
      ${field('cNote', 'Notiz (optional)', w?.note, '')}
      <button class="btn primary block" id="cSave">${cid ? 'Speichern' : 'Hinzufügen'}</button>
      <p class="sync-err" id="cErr"></p>`, (sh) => {
      onSheetClose = () => render();
      if (!w) sh.querySelector('#cPos').value = 'noun';
      sh.querySelector('#cSave').onclick = () => {
        const v = (id) => sh.querySelector('#' + id).value.trim();
        if (!v('cEs') || !v('cDe')) { sh.querySelector('#cErr').textContent = 'Bitte Spanisch und Deutsch ausfüllen.'; return; }
        const norm = (s) => A.strip(s.toLowerCase()).replace(/^(el\/la|los\/las|el|la|los|las)\s+/, '').trim();
        const dup = words().find((x) => x.id !== 'c:' + cid && norm(x.es) === norm(v('cEs')));
        const err = sh.querySelector('#cErr');
        if (dup && err.dataset.warned !== '1') {
          err.textContent = `„${dup.es}“ (${dup.de}) gibt es schon in der Liste. Nochmal tippen, um es trotzdem hinzuzufügen.`;
          err.dataset.warned = '1';
          return;
        }
        const id = cid || Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        const entry = { es: v('cEs'), de: v('cDe'), pos: v('cPos'), t: Date.now() };
        if (v('cG') && entry.pos === 'noun') entry.g = v('cG');
        for (const [k, f] of [['ex', 'cEx'], ['exDe', 'cExDe'], ['note', 'cNote']]) if (v(f)) entry[k] = v(f);
        vs().custom[id] = entry;
        A.state.statsUpdated = entry.t;
        invalidate(); built = false;
        A.save();
        closeSheet();
        if (!cid) toast('Wort hinzugefügt – es kommt beim Lernen als neues Wort');
      };
    });
  }

  // ═════════════════ RAHMEN ═════════════════
  function on(id, fn) { const b = $('#' + id); if (b) b.addEventListener('click', fn); }

  function renderSeg() {
    const seg = $('#vocabSeg');
    seg.innerHTML = [['learn', 'Lernen'], ['list', 'Wörterliste']].map(([v, l]) => `<button class="${mode === v ? 'on' : ''}" data-mode="${v}">${l}</button>`).join('');
    seg.querySelectorAll('button').forEach((b) => b.onclick = () => { mode = b.dataset.mode; render(); window.scrollTo(0, 0); });
  }
  function render() {
    renderSeg();
    $('#vocabScore').innerHTML = A.goalHtml();
    if (mode === 'learn') renderLearn(); else renderList();
  }

  // Statistik-Abschnitt
  function statsHtml() {
    const items = allItems(), all = words();
    if (!Object.keys(items).length) return '';
    const c = { new: 0, learning: 0, known: 0, mastered: 0, deleted: 0 };
    let dueNow = 0;
    const now = Date.now();
    for (const w of all) {
      const it = items[w.id];
      c[statusOf(it)]++;
      if (it && !it.del && it.due <= now) dueNow++;
    }
    return `<div class="section-title">Vokabeln</div>
      <div class="stat-grid">
        <div class="stat"><div class="v">${dueNow}</div><div class="l">jetzt fällig</div></div>
        <div class="stat"><div class="v">${c.known + c.learning}</div><div class="l">in Wiederholung</div></div>
        <div class="stat"><div class="v">${c.mastered}</div><div class="l">sehr gut</div></div>
      </div>
      <p class="hint">${all.length} Wörter insgesamt · ${c.new} noch neu · ${c.deleted} gelöscht</p>`;
  }

  window.Vocab = {
    show() { render(); },
    openSettings,
    invalidate() { invalidate(); },
    onSync() { invalidate(); if (A.currentTab() === 'vocab' && mode === 'list') renderList(); },
    statsHtml,
  };
})();
