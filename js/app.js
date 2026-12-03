(function () {
  'use strict';
  const Conj = window.Conj;
  const { conjugate, isInfinitive, stripAccents, TENSES, PERSONS, IMP_PERSONS } = Conj;
  const DB = window.VERBS;
  const COURSE = window.COURSE;
  // Kursabhängige Angaben aus dem Sprachpaket (siehe docs/courses.md)
  const IMP_TENSES = Conj.IMP_TENSES;
  const COMPOUND = Conj.COMPOUND;
  const LOCALE = Conj.LOCALE;
  const DEFAULT_TENSES = Conj.DEFAULT_TENSES;
  const Grammar = window.Grammar;
  const GROUP = Object.fromEntries(Grammar.GROUPS.map((g) => [g.id, g]));
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TENSE = Object.fromEntries(TENSES.map((t) => [t.id, t]));
  const isImp = (t) => IMP_TENSES.includes(t);

  // ——— Sprache ———
  const I18N = window.I18N;
  const t = I18N.t;
  // Short tense description, verb meaning, texts of a special-case group
  const tenseDesc = (tt) => tt.en;
  const meaning = (inf, c) => (c ? c.en : DB[inf] && DB[inf].en) || '';
  const groupText = (g, f) => g[f];
  const tenseInfo = (id, f) => Grammar.TENSE_INFO[id][f];

  // ——— Speicher ———
  const STORE_KEY = COURSE.storeKey; // Spanisch: conjuga:v1 – nie ändern
  const defaults = {
    settings: {
      tenses: DEFAULT_TENSES.slice(),
      persons: Conj.DEFAULT_PERSONS.slice(),
      verbSet: 'all',
      mode: 'single',
      accents: 'lenient',
      focusVerb: null,
      practiceMode: 'srs', // 'srs' = Wiederholen, 'free' = Frei üben
      dailyGoal: 30,
      newPerDay: 20,
    },
    favorites: [],
    stats: { total: { r: 0, w: 0 }, best: 0, byTense: {}, items: {}, days: {} },
  };
  let state;
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    const fresh = structuredClone(defaults); // tiefe Kopie, damit die Vorlage nie verändert wird
    state = {
      ...saved,
      settings: { ...fresh.settings, ...(saved.settings || {}) },
      favorites: saved.favorites || [],
      stats: { ...fresh.stats, ...(saved.stats || {}) },
    };
  } catch (e) {
    state = structuredClone(defaults);
  }
  // Sync-Felder: eigene Geräte-ID, Lernstände anderer Geräte, Zeitstempel
  state.deviceId = state.deviceId || (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  state.others = state.others || {};
  state.resetAt = state.resetAt || 0;
  state.favUpdated = state.favUpdated || 0;
  state.statsUpdated = state.statsUpdated || 0;
  // Tagesziel aus dem Willkommensbildschirm, der danach den Kurs gewechselt hat
  try {
    const pg = +localStorage.getItem('conjuga:welcomeGoal');
    if (pg) { state.settings.dailyGoal = pg; localStorage.removeItem('conjuga:welcomeGoal'); }
  } catch (e) { /* kein Speicher */ }

  let mergedCache = null;
  const saveLocal = () => { mergedCache = null; localStorage.setItem(STORE_KEY, JSON.stringify(state)); };
  const save = () => { saveLocal(); scheduleSync(); };
  const S = () => state.settings;

  // Lernstand aller Geräte zusammenführen (eigene Zählungen + die der anderen Geräte)
  function allStats() {
    if (mergedCache) return mergedCache;
    const others = Object.values(state.others).filter((d) => d && d.stats && d.updated >= state.resetAt);
    if (!others.length) return (mergedCache = state.stats);
    const m = { total: { r: 0, w: 0 }, best: 0, byTense: {}, items: {}, days: {}, lessons: {}, reading: {}, dialogues: {}, speaking: { tries: 0, good: 0 } };
    for (const s of [state.stats, ...others.map((d) => d.stats)]) {
      m.total.r += s.total?.r || 0;
      m.total.w += s.total?.w || 0;
      m.best = Math.max(m.best, s.best || 0);
      for (const [k, b] of Object.entries(s.byTense || {})) {
        const t = m.byTense[k] || (m.byTense[k] = { r: 0, w: 0 });
        t.r += b.r || 0; t.w += b.w || 0;
      }
      for (const [id, l] of Object.entries(s.lessons || {})) {
        const x = m.lessons[id];
        if (!x) { m.lessons[id] = { ...l }; continue; }
        x.best = Math.max(x.best || 0, l.best || 0);
        x.done = !!(x.done || l.done);
        if ((l.t || 0) > (x.t || 0)) { x.rv = l.rv; x.ri = l.ri; } // Auffrischungsplan: neuester Stand gewinnt
        x.t = Math.max(x.t || 0, l.t || 0);
      }
      for (const [id, l] of Object.entries(s.reading || {})) {
        const x = m.reading[id];
        if (!x) { m.reading[id] = { ...l }; continue; }
        x.score = Math.max(x.score || 0, l.score || 0); x.done = !!(x.done || l.done); x.t = Math.max(x.t || 0, l.t || 0);
      }
      for (const [id, l] of Object.entries(s.dialogues || {})) {
        const x = m.dialogues[id];
        if (!x) { m.dialogues[id] = { ...l }; continue; }
        x.best = Math.max(x.best || 0, l.best || 0); x.done = !!(x.done || l.done); x.t = Math.max(x.t || 0, l.t || 0);
      }
      m.speaking.tries += s.speaking?.tries || 0;
      m.speaking.good += s.speaking?.good || 0;
      for (const [d, n] of Object.entries(s.days || {})) m.days[d] = (m.days[d] || 0) + n;
      for (const [k, it] of Object.entries(s.items || {})) {
        const x = m.items[k];
        if (!x) { m.items[k] = { ...it }; continue; }
        x.r += it.r || 0; x.w += it.w || 0; x.a = (x.a || 0) + (it.a || 0);
        if (it.f && (!x.f || it.f < x.f)) x.f = it.f;
        // Wiederholungsplan: der zuletzt geübte Stand gewinnt
        if ((it.t || 0) > (x.t || 0)) { x.last = it.last; x.t = it.t; x.iv = it.iv; x.due = it.due; }
      }
    }
    return (mergedCache = m);
  }

  // ——— Verb-Cache ———
  const cache = new Map();
  function conj(inf) {
    if (!cache.has(inf)) cache.set(inf, conjugate(inf, DB));
    return cache.get(inf);
  }
  const ALL_VERBS = Object.keys(DB).sort((a, b) => a.localeCompare(b, LOCALE));

  // Verben je Sonderfall-Gruppe (einmal berechnet)
  let groupMembers = null;
  function members(id) {
    if (!groupMembers) {
      groupMembers = {};
      for (const v of ALL_VERBS) for (const g of Grammar.groupsOf(v, DB, window.Conj)) (groupMembers[g] = groupMembers[g] || []).push(v);
    }
    return groupMembers[id] || [];
  }
  const groupsOfVerb = (v) => (DB[v] || isInfinitive(v) ? Grammar.groupsOf(v, DB, window.Conj) : []);

  function verbsForSet(set) {
    if (S().focusVerb) return [S().focusVerb];
    if (set && set.startsWith('group:')) return members(set.slice(6));
    switch (set) {
      case 'irregular': return ALL_VERBS.filter((v) => conj(v).irregular);
      case 'regular': return ALL_VERBS.filter((v) => !conj(v).irregular);
      case 'reflexive': return ALL_VERBS.filter((v) => conj(v).reflexive);
      case 'favorites': return state.favorites.length ? state.favorites.slice() : [];
      default: return ALL_VERBS;
    }
  }

  // ——— Navigation ———
  let currentTab = 'practice';
  let detailFrom = 'verbs';
  function show(view) {
    document.body.classList.remove('vfit'); // Vokabel-Lernansicht setzt das wieder
    document.querySelectorAll('.view').forEach((v) => v.classList.add('hidden'));
    $('#view-' + view).classList.remove('hidden');
    $('#backBtn').classList.toggle('hidden', view !== 'detail');
    $('#settingsBtn').classList.toggle('hidden', view !== 'practice' && view !== 'vocab');
    $('#title').textContent = t('view.' + view);
    window.scrollTo(0, 0);
  }
  function setTab(tab) {
    if (tab === 'verbs') { grammarMode = 'verbs'; tab = 'grammar'; } // Verben liegen im Tab „Grammatik“
    currentTab = tab;
    document.querySelectorAll('.tabbar button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    show(tab);
    if (tab === 'stats') renderStats();
    if (tab === 'grammar') renderGrammar();
    if (tab === 'lessons' && (window.Learn || window.Lessons)) (window.Learn || window.Lessons).render();
    if (tab === 'vocab' && window.Vocab) window.Vocab.show();
    if (tab === 'practice') { renderFocusBanner(); if (!current) nextQuestion(); }
  }
  document.querySelectorAll('.tabbar button').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
  const scrollPos = {};
  $('#backBtn').addEventListener('click', () => {
    if (currentTab === 'lessons' && (window.Learn || window.Lessons) && (window.Learn || window.Lessons).back()) return;
    setTab(detailFrom);
    window.scrollTo(0, scrollPos[detailFrom] || 0);
  });

  // ═════════════════ ÜBEN ═════════════════
  let current = null; // { verb, tense, persons:[...], answered }
  let session = { r: 0, w: 0, streak: 0 };
  let lastKey = '';

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function allowedPersons(tense) {
    let ps = S().persons.slice();
    const all = [0, 1, 2, 3, 4, 5].filter((p) => !isImp(tense) || IMP_PERSONS[p] != null);
    ps = ps.filter((p) => all.includes(p));
    return ps.length ? ps : all;
  }

  // ——— Spaced Repetition ———
  const MIN = 60e3, DAY = 864e5;
  const LEARN_MS = 2 * MIN; // falsche Antwort: nach kurzer Zeit nochmal
  let extraNew = 0;
  // Ältere Einträge ohne Plan: zuletzt falsch → sofort fällig, zuletzt richtig → 1 Tag nach der Antwort
  function srsOf(it) {
    return {
      iv: it.iv ?? (it.last ? 1 : 0),
      due: it.due ?? (it.last === false ? 0 : (it.t || 0) + DAY),
    };
  }
  function startOfDay(ts = Date.now()) { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function dayKey(ts = Date.now()) {
    const d = new Date(ts);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function inTime(ts) {
    const days = Math.round((startOfDay(ts) - startOfDay()) / DAY);
    if (days <= 0) {
      const s = (ts - Date.now()) / 1000;
      if (s < 90) return t('time.soon');
      if (s < 3600) return t('time.inMinutes', { n: Math.round(s / 60) });
      const h = Math.round(s / 3600);
      return h === 1 ? t('time.inHour') : t('time.inHours', { n: h });
    }
    if (days === 1) return t('time.tomorrow');
    if (days < 60) return t('time.inDays', { n: days });
    return t('time.inMonths', { n: Math.round(days / 30) });
  }
  function ivLabel(iv) {
    if (iv === 0) return t('time.againSoon');
    if (iv === 1) return t('time.tomorrow');
    if (iv < 60) return t('time.inDays', { n: iv });
    return t('time.inMonths', { n: Math.round(iv / 30) });
  }

  function srsState(verbs) {
    const vset = new Set(verbs), tenses = S().tenses, now = Date.now(), today = startOfDay();
    const items = allStats().items;
    const due = [], soon = [];
    let nextDue = Infinity, newToday = 0;
    for (const [k, it] of Object.entries(items)) {
      if ((it.f || 0) >= today) newToday++;
      const [v, t, p] = k.split('|');
      if (!vset.has(v) || !tenses.includes(t) || !allowedPersons(t).includes(+p) || !TENSE[t]) continue;
      const s = srsOf(it);
      if (s.due <= now) due.push({ k, due: s.due, iv: s.iv });
      else {
        if (s.due < nextDue) nextDue = s.due;
        if (s.iv === 0 && s.due - now < 15 * MIN) soon.push({ k, due: s.due, iv: 0 });
      }
    }
    const newLeft = Math.max(0, (S().newPerDay ?? 20) + extraNew - newToday);
    return { due, soon, nextDue, newLeft, items };
  }
  function randomNewKey(verbs, items) {
    const tenses = S().tenses;
    for (let i = 0; i < 300; i++) {
      const v = pick(verbs), t = pick(tenses), p = pick(allowedPersons(t));
      const k = `${v}|${t}|${p}`;
      if (!items[k] && conj(v)) return k;
    }
    return null;
  }
  // Reihenfolge: fällige Wiederholungen → neue Formen → bald fällige Fehler
  function pickSrs(verbs, st) {
    const from = (list) => {
      const l = list.filter((x) => x.k !== lastKey).sort((a, b) => a.due - b.due).slice(0, 6);
      return l.length ? pick(l) : null;
    };
    let x = from(st.due), kind = x ? (x.iv === 0 ? 'again' : 'review') : null;
    if (!x && st.newLeft > 0) { const k = randomNewKey(verbs, st.items); if (k) { x = { k }; kind = 'new'; } }
    if (!x) { x = from(st.soon); kind = 'again'; }
    if (!x) { const l = st.due.concat(st.soon); if (l.length) { x = l[0]; kind = 'again'; } }
    if (!x) return null;
    const [verb, tense, p] = x.k.split('|');
    return { key: x.k, verb, tense, person: +p, kind };
  }
  function renderSrsInfo(st) {
    const el = $('#srsInfo');
    if (S().practiceMode === 'free' || !st) { el.textContent = ''; return; }
    el.textContent = t('practice.srsInfo', { due: st.due.length, n: st.newLeft });
  }
  function renderPracticeSeg() {
    const seg = $('#practiceSeg');
    seg.innerHTML = '';
    const modes = [['srs', t('practice.srs')], ['free', t('practice.free')]];
    if (window.Exercises) modes.push(...window.Exercises.modes()); // Lückensätze, Hören (js/exercises.js)
    const cur = modes.some(([v]) => v === S().practiceMode) ? S().practiceMode : 'srs';
    modes.forEach(([v, l]) => {
      const b = document.createElement('button');
      b.textContent = l;
      b.className = cur === v ? 'on' : '';
      b.addEventListener('click', () => { S().practiceMode = v; save(); renderPracticeSeg(); nextQuestion(); });
      seg.appendChild(b);
    });
  }
  function renderDone(st) {
    current = null;
    $('#quiz').classList.add('done');
    $('#qBadge').classList.add('hidden');
    $('#qTense').textContent = t('practice.srs');
    $('#qVerb').textContent = t('practice.allDone');
    $('#qDe').textContent = t('practice.nothingDue') + (st.nextDue < Infinity ? t('practice.nextReview', { when: inTime(st.nextDue) }) : '');
    $('#qBody').innerHTML = `<div class="done-actions">
      <button class="btn primary" id="moreNew">${esc(t('practice.moreNew'))}</button>
      <button class="btn" id="goFree">${esc(t('practice.free'))}</button></div>`;
    $('#moreNew').addEventListener('click', () => { extraNew += 10; nextQuestion(); });
    $('#goFree').addEventListener('click', () => { S().practiceMode = 'free'; save(); renderPracticeSeg(); nextQuestion(); });
  }

  function nextQuestion() {
    // Eigene Übungsarten (Lückensätze, Hören) übernehmen die Karte
    const ex = window.Exercises && window.Exercises.handles(S().practiceMode);
    $('#quiz').classList.toggle('hidden', !!ex);
    $('#exercise').classList.toggle('hidden', !ex);
    if (ex) { current = null; window.Exercises.render($('#exercise')); return; }
    const verbs = verbsForSet(S().verbSet);
    const body = $('#qBody');
    $('#feedback').innerHTML = '';
    hideConjTable();
    $('#quiz').classList.remove('done');
    $('#qBadge').classList.add('hidden');
    renderSrsInfo(null);
    if (!verbs.length) {
      current = null;
      $('#qTense').textContent = '';
      $('#qVerb').textContent = t('practice.noVerbs');
      $('#qDe').textContent = t('practice.noVerbsHint');
      body.innerHTML = '';
      $('#checkBtn').disabled = true;
      return;
    }
    $('#checkBtn').disabled = false;
    const tenses = S().tenses;

    if (S().practiceMode !== 'free') {
      const st = srsState(verbs);
      renderSrsInfo(st);
      const q = pickSrs(verbs, st);
      if (!q) return renderDone(st);
      current = { verb: q.verb, tense: q.tense, persons: [q.person], answered: false, single: true, kind: q.kind };
      lastKey = q.key;
      const badge = $('#qBadge');
      badge.textContent = t('practice.badge.' + q.kind);
      badge.className = 'qbadge ' + q.kind;
      return renderQuestion();
    }

    const single = S().mode === 'single';

    let verb, tense, person;
    // 30 %: gezielt Fehler wiederholen, die zu den aktuellen Einstellungen passen
    const weak = single && Math.random() < 0.3
      ? Object.entries(allStats().items).filter(([k, it]) => {
          const [v, t, p] = k.split('|');
          return it.last === false && verbs.includes(v) && tenses.includes(t) && allowedPersons(t).includes(+p) && k !== lastKey;
        })
      : [];
    if (weak.length) {
      [verb, tense, person] = pick(weak)[0].split('|');
      person = +person;
    } else {
      for (let i = 0; i < 10; i++) {
        verb = pick(verbs); tense = pick(tenses); person = pick(allowedPersons(tense));
        if (`${verb}|${tense}|${person}` !== lastKey && (verbs.length === 1 || verb !== current?.verb)) break;
      }
    }
    current = { verb, tense, persons: single ? [person] : allowedPersons(tense), answered: false, single };
    lastKey = `${verb}|${tense}|${person}`;
    renderQuestion();
  }

  function renderQuestion() {
    const { verb, tense, persons } = current;
    const c = conj(verb);
    const tt = TENSE[tense];
    $('#qTense').innerHTML = `${esc(tt.name)}<small>${esc(tenseDesc(tt))}</small>`;
    $('#qVerb').textContent = verb;
    $('#qDe').textContent = meaning(verb, c);
    const labels = isImp(tense) ? IMP_PERSONS : PERSONS;
    const placeholder = tense === IMP_TENSES[1] ? Conj.PLACEHOLDER.negImp : c.reflexive && !isImp(tense) ? Conj.PLACEHOLDER.reflexive : t('practice.placeholder');
    const inputAttrs = `class="answer" type="text" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" lang="${COURSE.id}"`;
    let html = '';
    if (current.single) {
      html = `<div class="quiz-person"><b>${esc(labels[persons[0]])}</b></div>`;
      if (c.reflexive) html += `<div class="refl-note">${esc(t('practice.reflNote'))}</div>`;
      html += `<input ${inputAttrs} enterkeyhint="go" id="answer0" placeholder="${esc(placeholder)}">`;
    } else {
      if (c.reflexive) html += `<div class="refl-note">${esc(t('practice.reflNoteShort'))}</div>`;
      html += '<div class="table-quiz">';
      persons.forEach((p, i) => {
        const last = i === persons.length - 1;
        html += `<label for="answer${i}">${esc(labels[p])}</label><input ${inputAttrs} enterkeyhint="${last ? 'go' : 'next'}" id="answer${i}">`;
        html += `<div class="solution hidden" id="sol${i}"></div>`;
      });
      html += '</div>';
    }
    $('#qBody').innerHTML = html;
    $('#checkBtn').textContent = t('practice.check');
    $('#revealBtn').classList.remove('hidden');
    const first = $('#answer0');
    first.focus({ preventScroll: true });
    lastInput = first;
  }

  function judge(input, verb, tense, person) {
    const c = conj(verb);
    const expected = c.tenses[tense][person];
    const alts = (c.alternatives[tense] || [])[person] || [];
    // typografische Apostrophe (iPhone-Tastatur: ’) wie ' behandeln – wichtig für Französisch/Italienisch
    const norm = (s) => s.trim().toLowerCase().replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ');
    const a = norm(input);
    const all = [expected, ...alts];
    if (all.some((e) => norm(e) === a)) return { res: 'ok', expected };
    if (a && all.some((e) => stripAccents(norm(e)) === stripAccents(a))) return { res: 'accent', expected };
    return { res: 'bad', expected };
  }

  function record(verb, tense, person, correct, accentSlip) {
    const st = state.stats;
    const key = `${verb}|${tense}|${person}`;
    const now = Date.now();
    const known = allStats().items[key]; // Stand über alle Geräte, vor dieser Antwort
    const prev = known ? srsOf(known) : null;
    const it = st.items[key] || (st.items[key] = { r: 0, w: 0, last: null, f: (known && known.f) || now });
    it[correct ? 'r' : 'w']++;
    if (accentSlip) it.a = (it.a || 0) + 1; // nur der Akzent war falsch (für die Fehleranalyse)
    it.last = correct;
    it.t = now;
    state.statsUpdated = now;
    // Wiederholungsplan: falsch → gleich nochmal; richtig & fällig → Abstand wächst (×2,5, max. 180 Tage)
    let iv, due;
    if (!correct) { iv = 0; due = now + LEARN_MS; }
    else if (!prev) { iv = 2; due = now + 2 * DAY; }
    else if (prev.iv === 0 || prev.due <= now + MIN) { iv = prev.iv === 0 ? 1 : Math.min(180, Math.round(prev.iv * 2.5)); due = startOfDay(now + iv * DAY) + 4 * 3600e3; }
    else { iv = prev.iv; due = prev.due; }
    if (iv === 2 && !prev) due = startOfDay(now + 2 * DAY) + 4 * 3600e3;
    it.iv = iv; it.due = due;
    st.days = st.days || {};
    st.days[dayKey(now)] = (st.days[dayKey(now)] || 0) + 1;
    const bt = st.byTense[tense] || (st.byTense[tense] = { r: 0, w: 0 });
    bt[correct ? 'r' : 'w']++;
    st.total[correct ? 'r' : 'w']++;
    if (correct) { session.r++; session.streak++; } else { session.w++; session.streak = 0; }
    st.best = Math.max(st.best || 0, session.streak);
    save();
    renderScore();
    return { iv, changed: !prev || !correct || prev.iv === 0 || prev.due <= now + MIN };
  }

  function dayStreak(days, goal) {
    let n = 0;
    const d = new Date();
    if ((days[dayKey(d)] || 0) < goal) d.setDate(d.getDate() - 1);
    while ((days[dayKey(d)] || 0) >= goal) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  function renderScore() {
    $('#scoreOk').textContent = `✓ ${session.r}`;
    $('#scoreBad').textContent = `✗ ${session.w}`;
    const days = allStats().days || {};
    const goal = S().dailyGoal || 30;
    const today = days[dayKey()] || 0;
    const g = $('#scoreGoal');
    g.textContent = `🎯 ${Math.min(today, goal)}/${goal}`;
    g.classList.toggle('reached', today >= goal);
    $('#scoreStreak').textContent = `🔥 ${dayStreak(days, goal)}`;
    $('#scoreStreak').title = t('practice.streakTitle');
    const vsc = $('#vocabScore');
    if (vsc) vsc.innerHTML = goalHtml();
  }

  // ——— Konjugationstabelle nach dem Prüfen ———
  // Markiert je Form: Endung (Akzentfarbe) und Abweichungen vom reinen Grundmuster (rot)
  function markForm(form, naive, endLen) {
    if (form == null) return '–';
    const cls = Array(form.length).fill('');
    if (form !== naive) {
      let p = 0;
      while (p < form.length && p < naive.length && form[p] === naive[p]) p++;
      let q = 0;
      while (q < form.length - p && q < naive.length - p && form[form.length - 1 - q] === naive[naive.length - 1 - q]) q++;
      if (p < form.length - q) for (let i = p; i < form.length - q; i++) cls[i] = 'x';
      else cls[Math.max(0, p - 1)] = 'x'; // nur etwas weggefallen (pon statt pone)
    }
    for (let i = Math.max(0, form.length - endLen); i < form.length; i++) if (!cls[i] && form[i] !== ' ') cls[i] = 'e';
    let h = '', cur = null, buf = '';
    const flush = () => { if (buf) h += cur ? `<span class="${cur === 'x' ? 'cx' : 'ce'}">${esc(buf)}</span>` : esc(buf); buf = ''; };
    for (let i = 0; i < form.length; i++) { if (cls[i] !== cur) { flush(); cur = cls[i]; } buf += form[i]; }
    flush();
    return h;
  }
  const COMPOUND_TENSES = new Set(COMPOUND);
  function conjTableHtml(verb, tense, person) {
    const c = conj(verb), reg = conjugate(verb, {}, { naive: true });
    const forms = c.tenses[tense], naive = reg.tenses[tense];
    const labels = isImp(tense) ? IMP_PERSONS : PERSONS;
    const lastWord = (f) => f.split(' ').pop();
    let rows = '';
    if (COMPOUND_TENSES.has(tense)) {
      forms.forEach((f, i) => {
        if (f == null) return;
        const words = f.split(' '), part = words.pop(), nPart = lastWord(naive[i]);
        rows += `<tr class="${i === person ? 'cur' : ''}"><td class="p">${esc(labels[i])}</td><td><span class="ce">${esc(words.join(' '))}</span> ${markForm(part, nPart, 0)}</td></tr>`;
      });
    } else {
      // Endungslänge aus dem Grundmuster: gemeinsamer Anfang aller (letzten) Wörter = Stamm
      const nw = naive.filter(Boolean).map(lastWord);
      let pre = nw[0] || '';
      for (const w of nw) while (!w.startsWith(pre)) pre = pre.slice(0, -1);
      forms.forEach((f, i) => {
        if (f == null) return;
        const endLen = naive[i] ? Math.max(0, lastWord(naive[i]).length - pre.length) : 0;
        rows += `<tr class="${i === person ? 'cur' : ''}"><td class="p">${esc(labels[i])}</td><td>${markForm(f, naive[i] || f, endLen)}</td></tr>`;
      });
    }
    return `<table class="ctable-t">${rows}</table>
      <div class="ctable-legend"><span class="ce">${esc(t('ctable.ending'))}</span> · <span class="cx">${esc(t('ctable.irregular'))}</span></div>`;
  }
  function showConjTable(verb, tense, person) {
    let el = $('#ctable');
    if (!el) {
      el = document.createElement('details');
      el.id = 'ctable';
      el.className = 'ctable';
      $('#feedback').after(el);
      el.addEventListener('toggle', () => { S().showTable = el.open; saveLocal(); });
    }
    el.open = S().showTable !== false;
    el.innerHTML = `<summary>${esc(t('ctable.title'))} · ${esc(TENSE[tense].name)}</summary>${conjTableHtml(verb, tense, person)}`;
    el.classList.remove('hidden');
  }
  function hideConjTable() { const el = $('#ctable'); if (el) el.classList.add('hidden'); $('#quiz').classList.remove('answered'); }

  function check(reveal = false) {
    if (!current) return;
    if (current.answered) return nextQuestion();
    current.answered = true;
    const lenient = S().accents === 'lenient';
    const fb = $('#feedback');
    const { verb, tense, persons } = current;
    let allOk = true;
    const msgs = [], extra = [];
    persons.forEach((p, i) => {
      const inp = $('#answer' + i);
      const r = judge(reveal ? '' : inp.value, verb, tense, p);
      const correct = r.res === 'ok' || (r.res === 'accent' && lenient);
      inp.classList.add(r.res === 'ok' ? 'ok' : r.res === 'accent' ? (lenient ? 'warn' : 'bad') : 'bad');
      if (!correct) allOk = false;
      const goal = S().dailyGoal || 30;
      const before = (allStats().days || {})[dayKey()] || 0;
      const rec = record(verb, tense, p, correct, r.res === 'accent');
      if (before < goal && before + 1 >= goal) extra.push(`<span class="ok">${esc(t('fb.goalReached'))}</span>`);
      if (current.single && S().practiceMode !== 'free' && rec.changed) {
        extra.push(`<span class="next-review">${esc(t('fb.nextReview', { when: ivLabel(rec.iv) }))}</span>`);
      }
      if (current.single) {
        if (r.res === 'ok') msgs.push(`<span class="ok">¡Correcto!</span>`);
        else if (r.res === 'accent') msgs.push(`<span class="warn">${esc(lenient ? t('fb.almost') : t('fb.accentWrong'))}</span> ${esc(t('fb.correctIs'))} <span class="sol">${esc(r.expected)}</span>`);
        else msgs.push(`<span class="bad">${esc(reveal ? t('fb.solution') : t('fb.wrong'))}</span> ${esc(t('fb.correct'))} <span class="sol">${esc(r.expected)}</span>`);
      } else if (r.res !== 'ok') {
        const sol = $('#sol' + i);
        sol.textContent = r.expected;
        sol.className = 'solution ' + (r.res === 'accent' ? 'warn' : 'bad');
      }
    });
    if (!current.single) {
      const n = persons.filter((p, i) => $('#answer' + i).classList.contains('ok') || ($('#answer' + i).classList.contains('warn'))).length;
      msgs.push(allOk ? `<span class="ok">${esc(t('fb.perfect', { n }))}</span>` : `<span class="${n ? 'warn' : 'bad'}">${esc(t('fb.nOfM', { n, m: persons.length }))}</span>`);
    }
    fb.innerHTML = msgs.concat(extra).join('<br>');
    $('#quiz').classList.add('answered');
    if (current.single) showConjTable(verb, tense, persons[0]);
    if (S().practiceMode !== 'free') renderSrsInfo(srsState(verbsForSet(S().verbSet)));
    $('#checkBtn').textContent = t('practice.next');
    $('#revealBtn').classList.add('hidden');
  }

  $('#checkBtn').addEventListener('click', () => check());
  $('#revealBtn').addEventListener('click', () => check(true));

  // Enter: prüfen / nächstes Feld / weiter
  $('#qBody').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const id = e.target.id || '';
    const idx = +id.replace('answer', '');
    if (!current.answered && !current.single) {
      const next = $('#answer' + (idx + 1));
      if (next) { next.focus(); return; }
    }
    check();
  });

  // Akzent-Tasten: Fokus im Eingabefeld behalten, damit die iPhone-Tastatur offen bleibt
  let lastInput = null;
  $('#qBody').addEventListener('focusin', (e) => { if (e.target.matches('.answer')) lastInput = e.target; });
  $('#accentbar').innerHTML = Conj.ACCENT_KEYS.map((k) => `<button>${esc(k)}</button>`).join('');
  $('#accentbar').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    e.preventDefault();
    const inp = lastInput && document.body.contains(lastInput) ? lastInput : $('#answer0');
    if (!inp || current?.answered) return;
    const s = inp.selectionStart ?? inp.value.length;
    const en = inp.selectionEnd ?? inp.value.length;
    inp.value = inp.value.slice(0, s) + b.textContent + inp.value.slice(en);
    inp.focus();
    inp.setSelectionRange(s + 1, s + 1);
  });

  function renderFocusBanner() {
    const f = S().focusVerb;
    const vs = S().verbSet || '';
    const grp = vs.startsWith('group:') && GROUP[vs.slice(6)];
    const label = f || (grp ? groupText(grp, 'name') : null);
    $('#focusBanner').classList.toggle('hidden', !label);
    if (label) $('#focusVerbName').textContent = label;
  }
  $('#focusClear').addEventListener('click', () => {
    S().focusVerb = null;
    if ((S().verbSet || '').startsWith('group:')) S().verbSet = 'all';
    save(); renderFocusBanner(); nextQuestion();
  });

  // ═════════════════ EINSTELLUNGEN ═════════════════
  function chip(label, on, onClick) {
    const b = document.createElement('button');
    b.className = 'chip' + (on ? ' on' : '');
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }
  function segmented(el, options, value, onChange, rerender = renderSettings) {
    el.innerHTML = '';
    options.forEach(([v, label]) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.className = v === value ? 'on' : '';
      b.addEventListener('click', () => { onChange(v); rerender(); });
      el.appendChild(b);
    });
  }
  const BASE_SETS = ['all', 'irregular', 'regular', 'reflexive', 'favorites'].map((v) => [v, t('set.' + v)]);
  function toggleIn(arr, v) {
    const i = arr.indexOf(v);
    if (i >= 0) { if (arr.length > 1) arr.splice(i, 1); } else arr.push(v);
  }
  function renderSettings() {
    const s = S();
    const tc = $('#tenseChips');
    tc.innerHTML = '';
    let mood = '';
    let wrap;
    TENSES.forEach((tn) => {
      if (tn.mood !== mood) {
        mood = tn.mood;
        const g = document.createElement('div');
        g.className = 'tense-group';
        g.textContent = mood;
        tc.appendChild(g);
        wrap = document.createElement('div');
        wrap.className = 'chips wrap';
        tc.appendChild(wrap);
      }
      wrap.appendChild(chip(tn.short || tn.name, s.tenses.includes(tn.id), () => { toggleIn(s.tenses, tn.id); renderSettings(); }));
    });
    const pc = $('#personChips');
    pc.innerHTML = '';
    (Conj.PERSON_CHIPS || PERSONS).forEach((label, i) => {
      pc.appendChild(chip(label, s.persons.includes(i), () => { toggleIn(s.persons, i); s.persons.sort(); renderSettings(); }));
    });
    const vc = $('#verbSetChips');
    vc.innerHTML = '';
    const pickSet = (v) => () => { s.verbSet = v; s.focusVerb = null; renderSettings(); };
    const base = document.createElement('div');
    base.className = 'chips wrap';
    BASE_SETS.forEach(([v, l]) => base.appendChild(chip(l, s.verbSet === v && !s.focusVerb, pickSet(v))));
    vc.appendChild(base);
    let cat = '', row;
    Grammar.GROUPS.filter((g) => g.id !== 'reflexive').forEach((g) => {
      if (g.cat !== cat) {
        cat = g.cat;
        const h = document.createElement('div');
        h.className = 'tense-group';
        h.textContent = t('settings.groupsPrefix') + ' · ' + groupText(g, 'cat');
        vc.appendChild(h);
        row = document.createElement('div');
        row.className = 'chips wrap';
        vc.appendChild(row);
      }
      row.appendChild(chip(groupText(g, 'name'), s.verbSet === 'group:' + g.id && !s.focusVerb, pickSet('group:' + g.id)));
    });
    segmented($('#modeSeg'), [['single', t('settings.single')], ['table', t('settings.table')]], s.mode, (v) => (s.mode = v));
    segmented($('#goalSeg'), [[10, '10'], [20, '20'], [30, '30'], [50, '50'], [100, '100']], s.dailyGoal, (v) => (s.dailyGoal = v));
    segmented($('#newSeg'), [[5, '5'], [10, '10'], [20, '20'], [30, '30'], [50, '50']], s.newPerDay, (v) => (s.newPerDay = v));
    segmented($('#accentSeg'), [['lenient', t('settings.lenient')], ['strict', t('settings.strict')]], s.accents, (v) => (s.accents = v));
    save();
  }
  document.querySelector('.quick').addEventListener('click', (e) => {
    const p = e.target.dataset.preset;
    if (!p) return;
    S().tenses = p === 'all' ? TENSES.map((tn) => tn.id) : DEFAULT_TENSES.slice();
    renderSettings();
  });
  let settingsSnapshot = '';
  function openSheet() {
    settingsSnapshot = JSON.stringify(S());
    renderSettings();
    $('#sheet').classList.remove('hidden');
    $('#sheetBackdrop').classList.remove('hidden');
  }
  function closeSheet() {
    $('#sheet').classList.add('hidden');
    $('#sheetBackdrop').classList.add('hidden');
    renderFocusBanner();
    renderScore();
    if (JSON.stringify(S()) !== settingsSnapshot) nextQuestion();
  }
  $('#settingsBtn').addEventListener('click', () => (currentTab === 'vocab' && window.Vocab ? window.Vocab.openSettings() : openSheet()));
  $('#sheetDone').addEventListener('click', closeSheet);
  $('#sheetBackdrop').addEventListener('click', closeSheet);

  // ═════════════════ VERBEN ═════════════════
  let verbFilter = 'all';
  function renderVerbFilter() {
    const el = $('#verbFilter');
    el.innerHTML = '';
    const opts = BASE_SETS.concat(Grammar.GROUPS.filter((g) => g.id !== 'reflexive').map((g) => ['group:' + g.id, groupText(g, 'name')]));
    opts.forEach(([v, l]) => {
      el.appendChild(chip(l, verbFilter === v, () => { verbFilter = v; renderVerbFilter(); renderVerbList(); }));
    });
  }
  function renderVerbList() {
    const q = stripAccents($('#search').value.trim().toLowerCase());
    let list = verbFilter === 'favorites' ? state.favorites.slice().sort((a, b) => a.localeCompare(b, LOCALE)) : ALL_VERBS;
    if (verbFilter === 'irregular') list = list.filter((v) => conj(v).irregular);
    if (verbFilter === 'regular') list = list.filter((v) => !conj(v).irregular);
    if (verbFilter === 'reflexive') list = list.filter((v) => conj(v).reflexive);
    if (verbFilter.startsWith('group:')) list = members(verbFilter.slice(6));
    if (q) {
      const starts = [], contains = [];
      list.forEach((v) => {
        const inf = stripAccents(v), en = stripAccents((DB[v]?.en || '').toLowerCase());
        if (inf.startsWith(q)) starts.push(v);
        else if (inf.includes(q) || en.includes(q)) contains.push(v);
      });
      list = starts.concat(contains);
    }
    const ul = $('#verbList');
    let html = '';
    const raw = $('#search').value.trim().toLowerCase();
    if (raw && isInfinitive(raw) && !DB[raw]) {
      html += `<li data-verb="${esc(raw)}"><div class="main"><div class="inf">${esc(raw)}</div><div class="de">${esc(t('verbs.notInList'))}</div></div><span>›</span></li>`;
    }
    list.forEach((v) => {
      const c = conj(v);
      const fav = state.favorites.includes(v);
      html += `<li data-verb="${esc(v)}"><div class="main"><div class="inf">${esc(v)} ${fav ? '<span class="fav">★</span>' : ''}</div><div class="de">${esc(meaning(v, c))}</div></div>${c.irregular ? `<span class="badge irr">${esc(t('verbs.irrShort'))}</span>` : ''}</li>`;
    });
    if (!html) html = `<div class="empty">${verbFilter === 'favorites' && !state.favorites.length ? esc(t('verbs.noFavorites')) : esc(t('verbs.notFound'))}</div>`;
    ul.innerHTML = html;
  }
  $('#search').addEventListener('input', renderVerbList);
  $('#verbList').addEventListener('click', (e) => {
    const li = e.target.closest('li[data-verb]');
    if (li) openDetail(li.dataset.verb, 'verbs');
  });

  // ——— Detail ———
  let detailVerb = null;
  function openDetail(inf, from) {
    detailVerb = inf;
    detailFrom = from;
    scrollPos[from] = window.scrollY;
    const c = conj(inf);
    if (!c) return;
    const reg = conjugate(inf, {}, { naive: true }); // reines Grundmuster zum Vergleich
    show('detail');
    $('#dInf').textContent = inf;
    $('#dDe').textContent = meaning(inf, c);
    updateStar();
    $('#dMeta').innerHTML =
      `<span>${esc(t('detail.participle'))} <b class="${c.participio !== reg.participio ? 'irr' : ''}">${esc(c.participio)}</b></span>` +
      `<span>${esc(t('detail.gerund'))} <b class="${c.gerundio !== reg.gerundio ? 'irr' : ''}">${esc(c.gerundio)}</b></span>` +
      (c.irregular ? `<span class="badge irr">${esc(t('detail.irregular'))}</span>` : `<span class="badge">${esc(t('detail.regular'))}</span>`) +
      groupsOfVerb(inf).filter((id) => !id.startsWith('reg-')).map((id) => `<button class="group-tag" data-group="${id}">${esc(groupText(GROUP[id], 'name'))}</button>`).join('') +
      (c.known ? '' : `<div class="unknown-note">${esc(t('detail.unknown'))}</div>`);
    let html = '';
    let mood = '';
    TENSES.forEach((tn) => {
      if (tn.mood !== mood) {
        if (mood) html += '</div>';
        mood = tn.mood;
        html += `<div class="mood">${esc(mood)}</div><div class="tables">`;
      }
      const labels = isImp(tn.id) ? IMP_PERSONS : PERSONS;
      html += `<div class="tense-card"><h4>${esc(tn.name)}</h4><div class="sub">${esc(tenseDesc(tn))}</div><table>`;
      c.tenses[tn.id].forEach((f, i) => {
        if (f == null) return;
        const irr = f !== reg.tenses[tn.id][i];
        html += `<tr><td class="p">${esc(labels[i])}</td><td class="${irr ? 'irr' : ''}">${esc(f)}</td></tr>`;
      });
      html += '</table></div>';
    });
    html += '</div>';
    $('#dTables').innerHTML = html;
  }
  $('#dMeta').addEventListener('click', (e) => {
    const b = e.target.closest('[data-group]');
    if (b) openGroup(b.dataset.group);
  });
  function updateStar() {
    const fav = state.favorites.includes(detailVerb);
    $('#dStar').textContent = fav ? '★' : '☆';
    $('#dStar').setAttribute('aria-pressed', fav);
  }
  $('#dStar').addEventListener('click', () => {
    toggleFav(detailVerb);
    updateStar();
  });
  function toggleFav(v) {
    const i = state.favorites.indexOf(v);
    if (i >= 0) state.favorites.splice(i, 1); else state.favorites.push(v);
    state.favUpdated = Date.now();
    save();
  }
  $('#dPractice').addEventListener('click', () => {
    S().focusVerb = detailVerb;
    save();
    current = null;
    setTab('practice');
    nextQuestion();
  });

  // ═════════════════ GRAMMATIK ═════════════════
  let grammarMode = 'tenses';
  const openCards = new Set();
  const SHORT_P = Conj.TABLE_PERSONS || Conj.PERSONS_SHORT;
  const SHORT_IMP = Conj.SHORT_IMP;

  // Stamm/Endung trennen: gemeinsamer Anfang aller Formen = Stamm
  function markEndings(forms, compound) {
    if (compound) return forms.map((f) => (f == null ? null : `<span class="end">${esc(f.split(' ')[0])}</span> ${esc(f.split(' ').slice(1).join(' '))}`));
    const fs = forms.filter(Boolean);
    let p = fs[0];
    for (const f of fs) while (!f.startsWith(p)) p = p.slice(0, -1);
    return forms.map((f) => (f == null ? null : esc(f.slice(0, p.length)) + `<span class="end">${esc(f.slice(p.length))}</span>`));
  }

  function endingsTable(tid) {
    const verbs = Conj.MODEL_VERBS;
    const cols = verbs.map((v) => markEndings(conj(v).tenses[tid], COMPOUND.includes(tid)));
    const labels = isImp(tid) ? SHORT_IMP : SHORT_P;
    let h = '<table class="endings"><tr><th></th>' + verbs.map((v) => `<th>${v}</th>`).join('') + '</tr>';
    for (let i = 0; i < 6; i++) {
      if (labels[i] == null) continue;
      h += `<tr><td class="p">${labels[i]}</td>` + cols.map((c) => `<td>${c[i] ?? '–'}</td>`).join('') + '</tr>';
    }
    return h + '</table>';
  }

  // Beispieltabelle mit markierten Abweichungen
  function exampleCard(verb, tid) {
    const c = conj(verb);
    const reg = conjugate(verb, {}, { naive: true });
    const labels = isImp(tid) ? SHORT_IMP : SHORT_P;
    let h = `<div class="ex-card" data-verb="${esc(verb)}"><h5>${esc(verb)} <span>· ${esc(TENSE[tid].name.replace('Pretérito ', '').replace(/^./, (m) => m.toUpperCase()))}</span></h5><table>`;
    c.tenses[tid].forEach((f, i) => {
      if (f == null) return;
      h += `<tr><td class="p">${labels[i]}</td><td class="${f !== reg.tenses[tid][i] ? 'irr' : ''}">${esc(f)}</td></tr>`;
    });
    return h + '</table></div>';
  }

  function tensesHtml() {
    let h = '', mood = '';
    TENSES.forEach((tn) => {
      const info = Grammar.TENSE_INFO[tn.id];
      if (tn.mood !== mood) { mood = tn.mood; h += `<div class="gcat">${esc(mood)}</div>`; }
      const key = 't:' + tn.id;
      const notes = tenseInfo(tn.id, 'notes');
      h += `<details class="gcard" data-key="${key}" ${openCards.has(key) ? 'open' : ''}>
        <summary><div><b>${esc(tn.name)}</b><span class="sub">${esc(tenseDesc(tn))}</span></div></summary>
        <div class="gbody">
          <p><span class="label">${esc(t('grammar.form'))}</span> ${tenseInfo(tn.id, 'form')}</p>
          ${endingsTable(tn.id)}
          <p><span class="label">${esc(t('grammar.use'))}</span> ${tenseInfo(tn.id, 'use')}</p>
          ${info.signal ? `<p><span class="label">${esc(t('grammar.signal'))}</span> <i>${info.signal}</i></p>` : ''}
          <ul class="ex">${info.examples.map((e) => `<li>${e}</li>`).join('')}</ul>
          ${(notes ? [].concat(notes) : []).map((n) => `<div class="note">${n}</div>`).join('')}
          ${info.groups.length ? `<div class="sub-title">${esc(t('grammar.groupsInTense'))}</div><div class="chips wrap">${info.groups.map((g) => `<button class="group-tag" data-group="${g}">${esc(groupText(GROUP[g], 'name'))}</button>`).join('')}</div>` : ''}
          <button class="btn primary block" data-practice-tense="${tn.id}">${esc(t('grammar.practiceTense'))}</button>
        </div>
      </details>`;
    });
    return h;
  }

  function groupsHtml() {
    let h = `<p class="hint">${t('grammar.groupsHint')}</p>`, cat = '';
    Grammar.GROUPS.forEach((g) => {
      if (g.cat !== cat) { cat = g.cat; h += `<div class="gcat">${esc(groupText(g, 'cat'))}</div>`; }
      const key = 'g:' + g.id;
      const list = members(g.id);
      h += `<details class="gcard" id="group-${g.id}" data-key="${key}" ${openCards.has(key) ? 'open' : ''}>
        <summary><div><b>${esc(groupText(g, 'name'))}</b><span class="sub">${esc(groupText(g, 'short'))} · ${esc(list.length === 1 ? t('grammar.verbCount1') : t('grammar.verbCount', { n: list.length }))}</span></div></summary>
        <div class="gbody">
          <p>${groupText(g, 'desc')}</p>
          <div class="ex-grid ${g.examples.length === 1 ? 'one' : ''}">${g.examples.map(([v, t]) => exampleCard(v, t)).join('')}</div>
          <div class="sub-title">${esc(t('grammar.allVerbs'))}</div>
          <div class="chips wrap">${list.map((v) => `<button class="chip small" data-verb="${esc(v)}">${esc(v)}${g.show ? ` <span>· ${esc(g.show(conj(v)))}</span>` : ''}</button>`).join('')}</div>
          <button class="btn primary block" data-practice-group="${g.id}">${esc(t('grammar.practiceGroup'))}</button>
        </div>
      </details>`;
    });
    return h;
  }

  function renderGrammar() {
    const seg = $('#grammarSeg');
    seg.innerHTML = '';
    [['tenses', t('grammar.tenses')], ['groups', t('grammar.groups')], ['verbs', t('grammar.verbs')]].forEach(([v, l]) => {
      const b = document.createElement('button');
      b.textContent = l;
      b.className = v === grammarMode ? 'on' : '';
      b.addEventListener('click', () => { grammarMode = v; renderGrammar(); window.scrollTo(0, 0); });
      seg.appendChild(b);
    });
    $('#verbsPane').classList.toggle('hidden', grammarMode !== 'verbs');
    $('#grammarBody').classList.toggle('hidden', grammarMode === 'verbs');
    if (grammarMode === 'verbs') { $('#grammarBody').innerHTML = ''; renderVerbList(); }
    else $('#grammarBody').innerHTML = grammarMode === 'tenses' ? tensesHtml() : groupsHtml();
  }

  function openGroup(id) {
    grammarMode = 'groups';
    openCards.add('g:' + id);
    setTab('grammar');
    const el = document.getElementById('group-' + id);
    if (el) el.scrollIntoView({ block: 'start' });
  }

  $('#grammarBody').addEventListener('toggle', (e) => {
    const k = e.target.dataset && e.target.dataset.key;
    if (!k) return;
    if (e.target.open) openCards.add(k); else openCards.delete(k);
  }, true);
  $('#grammarBody').addEventListener('click', (e) => {
    const el = e.target.closest('[data-verb],[data-group],[data-practice-tense],[data-practice-group]');
    if (!el) return;
    const d = el.dataset;
    if (d.verb) return openDetail(d.verb, 'grammar');
    if (d.group) return openGroup(d.group);
    if (d.practiceTense) S().tenses = [d.practiceTense];
    if (d.practiceGroup) S().verbSet = 'group:' + d.practiceGroup;
    S().focusVerb = null;
    save();
    current = null;
    setTab('practice');
  });

  // ═════════════════ PROFIL (Tab „stats“) ═════════════════
  // Kopfkarte (Avatar, Name, Kurs, Serie, Tagesziel, Abzeichen) + Reiter Overview · Friends · Settings
  let profSeg = 'overview';
  const PROF_SEGS = [['overview', 'prof.overview'], ['friends', 'prof.friends'], ['settings', 'prof.settings']];
  function setProfSeg(id) {
    profSeg = id;
    document.querySelectorAll('#profSeg button').forEach((b) => { const on = b.dataset.seg === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    document.querySelectorAll('#view-stats .prof-pane').forEach((p) => p.classList.toggle('hidden', p.id !== 'pp-' + id));
  }
  // Profil öffnen (optional Reiter + Abschnitt, zu dem gescrollt wird)
  function openProfile(seg, targetSel) {
    if (seg) profSeg = seg;
    setTab('stats');
    if (targetSel) {
      const el = document.querySelector(targetSel);
      if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    }
  }
  function renderStats() {
    const st = allStats();
    const total = st.total.r + st.total.w;
    const pct = (r, w) => (r + w ? Math.round((r / (r + w)) * 100) : 0);
    // ——— Overview ———
    let ov = `<div class="stat-grid">
      <div class="stat"><div class="v">${total}</div><div class="l">${esc(t('stats.answers'))}</div></div>
      <div class="stat"><div class="v">${pct(st.total.r, st.total.w)}%</div><div class="l">${esc(t('stats.correct'))}</div></div>
      <div class="stat"><div class="v">${st.best || 0}</div><div class="l">${esc(t('stats.best'))}</div></div>
    </div>`;
    if (!total) ov += `<div class="card empty-card"><div class="empty-ic">📈</div><p>${esc(t('stats.empty'))}</p><button class="btn primary" id="goPractice">${esc(t('prof.startPractice'))}</button></div>`;
    ov += srsStatsHtml(st);
    ov += analysisHtml(st);
    if (window.Vocab) ov += window.Vocab.statsHtml();
    const tenseRows = TENSES.filter((tn) => st.byTense[tn.id]);
    if (tenseRows.length) {
      ov += `<div class="section-title">${esc(t('stats.byTense'))}</div><div class="bars">`;
      tenseRows.forEach((tn) => {
        const b = st.byTense[tn.id];
        const p = pct(b.r, b.w);
        ov += `<div class="bar-row"><span>${esc(tn.name)}</span><span class="n">${p}% · ${b.r + b.w}</span><div class="bar"><i style="width:${p}%"></i></div></div>`;
      });
      ov += '</div>';
    }
    const mistakes = Object.entries(st.items)
      .filter(([, it]) => it.w > 0)
      .sort((a, b) => (b[1].last === false) - (a[1].last === false) || b[1].w - b[1].r - (a[1].w - a[1].r) || b[1].w - a[1].w)
      .slice(0, 20);
    if (mistakes.length) {
      ov += `<div class="section-title">${esc(t('stats.mistakes'))}</div><ul class="mistakes">`;
      mistakes.forEach(([k, it]) => {
        const [v, tid, p] = k.split('|');
        const c = conj(v);
        if (!c || !c.tenses[tid]) return;
        const labels = isImp(tid) ? IMP_PERSONS : PERSONS;
        ov += `<li><div><b>${esc(c.tenses[tid][p])}</b><div class="meta">${esc(v)} · ${esc(TENSE[tid].name)} · ${esc(labels[p])}</div></div><span class="cnt">${it.w}✗ ${it.r}✓</span></li>`;
      });
      ov += '</ul>';
    }
    if (window.Badges) ov += `<div class="card badges-card" id="allBadges">${window.Badges.html()}</div>`;
    // ——— Friends ———
    const fr = window.Social ? window.Social.friendsHtml() : '';
    // ——— Settings ———
    let se = `<div class="section-title first">${esc(t('course.title'))}</div><div class="card lang-card" id="courseCard"><div class="segmented course-seg" id="courseSeg">${
      COURSE.ORDER.map((id) => { const c = COURSE.ALL[id]; return `<button class="${COURSE.id === id ? 'on' : ''}" data-course="${id}" lang="${id}"><span class="flag">${c.flag}</span>${esc(c.name)}</button>`; }).join('')}</div>
      <p class="hint">${esc(t('course.hint'))}</p></div>`;
    se += `<div class="section-title">${esc(t('prof.goals'))}</div><div class="card goals-card">
      <div class="tense-group">${esc(t('prof.dailyGoal'))}</div><div class="segmented" id="pGoalSeg"></div>
      <div class="tense-group">${esc(t('prof.newPerDay'))}</div><div class="segmented" id="pNewSeg"></div>
      <button class="btn block row-btn" id="moreSettings"><span>${esc(t('prof.moreSettings'))}</span><span aria-hidden="true">›</span></button></div>`;
    se += `<div class="section-title" id="accountTitle">${esc(t('prof.account'))}</div><div class="card sync-card" id="syncCard"></div>`;
    if (window.Social) se += window.Social.settingsHtml();
    se += `<div class="section-title danger-title">${esc(t('prof.danger'))}</div><button class="btn danger-btn" id="resetStats">${esc(t('stats.reset'))}</button>`;
    $('#view-stats').innerHTML = `<div class="card prof-head" id="profHead"></div>
      <div class="segmented prof-seg" id="profSeg" role="tablist">${PROF_SEGS.map(([id, k]) => `<button role="tab" data-seg="${id}">${esc(t(k))}</button>`).join('')}</div>
      <div class="prof-pane" id="pp-overview">${ov}</div>
      <div class="prof-pane" id="pp-friends">${fr}</div>
      <div class="prof-pane" id="pp-settings">${se}</div>`;
    setProfSeg(profSeg);
    document.querySelectorAll('#profSeg button').forEach((b) => b.addEventListener('click', () => { setProfSeg(b.dataset.seg); window.scrollTo(0, 0); }));
    const gp = $('#goPractice');
    if (gp) gp.addEventListener('click', () => setTab('practice'));
    $('#courseSeg').querySelectorAll('[data-course]').forEach((b) => b.addEventListener('click', async () => {
      const id = b.dataset.course;
      if (id === COURSE.id) return;
      if (Sync.load() && syncTimer) await syncNow(); // offene Änderungen vorher sichern
      COURSE.select(id);
      location.reload();
    }));
    renderProfileGoals();
    $('#moreSettings').addEventListener('click', openSheet);
    renderSyncCard();
    if (window.Social) window.Social.bindStats();
    document.querySelectorAll('[data-drill]').forEach((b) => b.addEventListener('click', () => drill(b.dataset.drill)));
    document.querySelectorAll('[data-open-seg]').forEach((b) => b.addEventListener('click', () => openProfile(b.dataset.openSeg, b.dataset.target)));
    $('#resetStats').addEventListener('click', () => {
      const synced = !!Sync.load();
      if (!confirm(synced ? t('stats.resetConfirmSync') : t('stats.resetConfirm'))) return;
      state.stats = structuredClone(defaults.stats);
      state.others = {};
      state.resetAt = Date.now();
      state.statsUpdated = state.resetAt;
      session = { r: 0, w: 0, streak: 0 };
      save();
      renderScore();
      renderStats();
    });
  }
  function renderProfileGoals() {
    const s = S();
    const again = () => { save(); renderScore(); renderProfileGoals(); if (window.Social) window.Social.renderHead(); };
    segmented($('#pGoalSeg'), [[10, '10'], [20, '20'], [30, '30'], [50, '50'], [100, '100']], s.dailyGoal, (v) => (s.dailyGoal = v), again);
    segmented($('#pNewSeg'), [[5, '5'], [10, '10'], [20, '20'], [30, '30'], [50, '50']], s.newPerDay, (v) => (s.newPerDay = v), again);
  }

  // ——— Fehleranalyse: Schwachstellen nach Zeitform, Person, Sonderfall-Gruppe und Verb ———
  function analysis(st) {
    const add = (map, key, it) => { const x = map[key] || (map[key] = { r: 0, w: 0 }); x.r += it.r || 0; x.w += it.w || 0; };
    const by = { tense: {}, person: {}, group: {}, verb: {} };
    let accent = 0;
    for (const [k, it] of Object.entries(st.items || {})) {
      const [v, tid, p] = k.split('|');
      if (!TENSE[tid]) continue;
      accent += it.a || 0;
      add(by.tense, tid, it);
      add(by.person, p, it);
      add(by.verb, v, it);
      for (const g of groupsOfVerb(v)) if (!g.startsWith('reg-') && GROUP[g]) add(by.group, g, it);
    }
    const rows = [];
    for (const [type, map] of Object.entries(by)) {
      for (const [id, x] of Object.entries(map)) {
        const n = x.r + x.w;
        if (n >= (type === 'verb' ? 4 : 6) && x.w / n >= 0.12) rows.push({ type, id, n, w: x.w, rate: x.w / n });
      }
    }
    // schlechteste Quote zuerst, bei Gleichstand die häufigeren Fehler
    rows.sort((a, b) => b.rate - a.rate || b.w - a.w);
    return { rows: rows.slice(0, 8), accent };
  }
  function drillLabel(type, id) {
    if (type === 'tense') return TENSE[id].name;
    if (type === 'person') return PERSONS[id];
    if (type === 'group') return groupText(GROUP[id], 'name');
    return id;
  }
  function analysisHtml(st) {
    const { rows, accent } = analysis(st);
    if (!rows.length && !accent) return '';
    let h = `<div class="section-title">${esc(t('an.title'))}</div><div class="card analysis">`;
    if (rows.length) {
      h += `<p class="hint">${esc(t('an.intro'))}</p><ul class="weak">` + rows.map((r) => `<li>
        <div class="weak-main"><span class="weak-type">${esc(t('an.' + r.type))}</span><b>${esc(drillLabel(r.type, r.id))}</b>
          <div class="bar bad"><i style="width:${Math.round(r.rate * 100)}%"></i></div>
          <small>${esc(t('an.rate', { p: Math.round(r.rate * 100), w: r.w, n: r.n }))}</small></div>
        <button class="btn small" data-drill="${r.type}|${esc(r.id)}">${esc(t('an.practice'))}</button></li>`).join('') + '</ul>';
    } else h += `<p class="hint">${esc(t('an.none'))}</p>`;
    if (accent) h += `<p class="hint">✍️ ${esc(t('an.accent', { n: accent }))}</p>`;
    return h + '</div>';
  }
  // Gezielt üben: Auswahl auf die Schwachstelle setzen und zum Üben wechseln
  function drill(spec) {
    const [type, id] = spec.split('|');
    const s = S();
    if (type === 'tense') s.tenses = [id];
    if (type === 'person') s.persons = [Number(id)];
    if (type === 'group') { s.verbSet = 'group:' + id; s.focusVerb = null; }
    if (type === 'verb') s.focusVerb = id;
    if (window.Exercises && window.Exercises.handles(s.practiceMode)) s.practiceMode = 'srs';
    save();
    renderPracticeSeg();
    setTab('practice');
    nextQuestion();
  }

  function colChart(cols) {
    const max = Math.max(1, ...cols.map((c) => c.v));
    return '<div class="colchart">' + cols.map((c) =>
      `<div class="col"><b>${c.v || ''}</b><i class="${c.v ? (c.cls || '') : 'zero'}" style="height:${Math.round((c.v / max) * 70)}%"></i><span>${c.l}</span></div>`).join('') + '</div>';
  }
  function srsStatsHtml(st) {
    const items = Object.values(st.items);
    if (!items.length) return '';
    const now = Date.now(), today = startOfDay();
    let dueNow = 0, learned = 0, solid = 0;
    const fc = Array(7).fill(0);
    for (const it of items) {
      const s = srsOf(it);
      if (s.due <= now) dueNow++;
      if (s.iv >= 1) learned++;
      if (s.iv >= 21) solid++;
      const d = Math.max(0, Math.floor((startOfDay(s.due) - today) / DAY));
      if (d < 7) fc[d]++;
    }
    const wd = (i) => (i === 0 ? esc(t('time.today')) : new Date(today + i * DAY + 12 * 3600e3).toLocaleDateString(I18N.locale, { weekday: 'short' }).replace('.', ''));
    const goal = S().dailyGoal || 30;
    const days = st.days || {};
    const act = [];
    for (let i = 13; i >= 0; i--) {
      const ts = today - i * DAY + 12 * 3600e3;
      const v = days[dayKey(ts)] || 0;
      act.push({ v, l: i === 0 ? `<em>${esc(t('time.today'))}</em>` : String(new Date(ts).getDate()), cls: v >= goal ? 'goal' : '' });
    }
    return `<div class="section-title">${esc(t('stats.review'))}</div>
      <div class="stat-grid">
        <div class="stat"><div class="v">${dueNow}</div><div class="l">${esc(t('stats.dueNow'))}</div></div>
        <div class="stat"><div class="v">${learned}</div><div class="l">${esc(t('stats.inReview'))}</div></div>
        <div class="stat"><div class="v">${solid}</div><div class="l">${esc(t('stats.solid'))}</div></div>
      </div>
      <div class="section-title">${esc(t('stats.next7'))}</div>
      ${colChart(fc.map((v, i) => ({ v, l: wd(i) })))}
      <div class="section-title">${esc(t('stats.last14'))}</div>
      ${colChart(act)}
      <p class="hint">${esc(t('stats.srsHint', { n: dayStreak(days, goal), goal }))}</p>`;
  }

  // ═════════════════ SYNCHRONISIERUNG ═════════════════
  function deviceName() {
    const ua = navigator.userAgent;
    let n = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad'
      : /Macintosh/.test(ua) ? (navigator.maxTouchPoints > 1 ? 'iPad' : 'Mac')
      : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows-PC' : 'Computer';
    const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    return n + (standalone ? ' (App)' : ' (Browser)');
  }

  // Dokument für den Server bauen: anderer Geräte-Stand + eigener Stand
  function buildDoc(remote) {
    const doc = remote ? structuredClone(remote) : {};
    doc.app = 'conjuga';
    doc.version = 1;
    doc.devices = doc.devices || {};
    for (const [id, d] of Object.entries(state.others)) {
      if (!doc.devices[id] || (doc.devices[id].updated || 0) < (d.updated || 0)) doc.devices[id] = d;
    }
    doc.devices[state.deviceId] = { name: deviceName(), updated: state.statsUpdated, stats: state.stats, vocab: state.vocab || {} };
    doc.resetAt = Math.max(doc.resetAt || 0, state.resetAt);
    doc.vocabResetAt = Math.max(doc.vocabResetAt || 0, state.vocabResetAt || 0);
    for (const [id, d] of Object.entries(doc.devices)) {
      if (id !== state.deviceId && (d.updated || 0) < doc.resetAt) delete doc.devices[id];
    }
    // Kurz-Statistik für die Freundesliste (alle Geräte zusammen)
    const days = allStats().days || {};
    const goal = S().dailyGoal || 30;
    const recent = {};
    let week = 0;
    for (let i = 0; i < 14; i++) {
      const k = dayKey(Date.now() - i * DAY);
      if (days[k]) recent[k] = days[k];
      if (i < 7) week += days[k] || 0;
    }
    doc.summary = {
      today: days[dayKey()] || 0, week, goal, streak: dayStreak(days, goal),
      total: Object.values(days).reduce((a, b) => a + b, 0), days: recent,
      badges: window.Badges ? window.Badges.earnedIds() : undefined,
    };
    if (state.favUpdated >= (doc.favUpdated || 0)) {
      doc.favorites = state.favorites.slice();
      doc.favUpdated = state.favUpdated;
    }
    return doc;
  }

  // Fremdes Dokument (vom Server oder importierte Datei) übernehmen
  function applyDoc(doc) {
    if (!doc || typeof doc !== 'object') throw new Error(t('sync.invalidFile'));
    if ((doc.resetAt || 0) > state.resetAt) {
      state.resetAt = doc.resetAt;
      state.others = {};
      if (state.statsUpdated < doc.resetAt) state.stats = structuredClone(defaults.stats);
    }
    for (const [id, d] of Object.entries(doc.devices || {})) {
      if (id === state.deviceId || !d || !d.stats || (d.updated || 0) < state.resetAt) continue;
      if (!state.others[id] || (state.others[id].updated || 0) <= (d.updated || 0)) state.others[id] = d;
    }
    if ((doc.vocabResetAt || 0) > (state.vocabResetAt || 0)) {
      state.vocabResetAt = doc.vocabResetAt;
      const own = (state.vocab && state.vocab.items) || {};
      for (const k of Object.keys(own)) if ((own[k].t || 0) < doc.vocabResetAt) delete own[k];
    }
    if ((doc.favUpdated || 0) > state.favUpdated && Array.isArray(doc.favorites)) {
      state.favorites = doc.favorites.slice();
      state.favUpdated = doc.favUpdated;
    }
    saveLocal();
    if (window.Vocab) window.Vocab.onSync();
  }

  let syncing = false, syncAgain = false, syncTimer = null;
  function scheduleSync(delay = 8000) {
    if (!Sync.load()) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(syncNow, delay);
  }
  async function syncNow() {
    clearTimeout(syncTimer);
    const cfg = Sync.load();
    if (!cfg) return;
    if (syncing) { syncAgain = true; return; }
    syncing = true;
    renderSyncCard();
    try {
      // Hat ein anderes Gerät zwischen Lesen und Schreiben gespeichert (412), erneut zusammenführen
      for (let attempt = 1; ; attempt++) {
        const { doc: remote, etag } = await Sync.read(cfg);
        applyDoc(remote);
        const doc = buildDoc(remote);
        if (JSON.stringify(doc) === JSON.stringify(remote)) break;
        try {
          await Sync.write(cfg, doc, etag);
          break;
        } catch (e) {
          if (e.status !== 412 || attempt >= 3) throw e;
        }
      }
      cfg.lastSync = Date.now();
      cfg.error = null;
    } catch (e) {
      cfg.error = e.message;
    }
    if (Sync.load()) Sync.store(cfg); // nicht wieder anlegen, falls inzwischen abgemeldet
    syncing = false;
    refreshAfterSync();
    if (syncAgain) { syncAgain = false; syncNow(); }
  }
  function refreshAfterSync() {
    renderScore();
    if (!$('#view-practice').classList.contains('hidden') && current && !current.answered && S().practiceMode !== 'free') renderSrsInfo(srsState(verbsForSet(S().verbSet)));
    if (!$('#view-practice').classList.contains('hidden') && !current) nextQuestion();
    if (!$('#view-stats').classList.contains('hidden')) { if (!document.activeElement || !document.activeElement.closest('#view-stats input')) renderStats(); }
    else if (!$('#view-grammar').classList.contains('hidden') && grammarMode === 'verbs') renderVerbList();
  }

  function ago(ts) {
    const s = Math.round((Date.now() - ts) / 1000);
    if (s < 60) return t('time.justNow');
    if (s < 3600) return t('time.minAgo', { n: Math.round(s / 60) });
    if (s < 86400) return t('time.hAgo', { n: Math.round(s / 3600) });
    return new Date(ts).toLocaleDateString(I18N.locale, { day: 'numeric', month: 'short', year: 'numeric' });
  }

  // Anmelden; bei anderem Konto als zuvor den lokalen Lernstand nicht mit dem neuen Konto vermischen
  async function loginWith(code, known) {
    const cfg = known || await Sync.login(code);
    if (state.account && state.account !== cfg.user) {
      if (!confirm(t('sync.switchUser', { from: state.account, to: cfg.user }))) return false;
      localStorage.setItem(STORE_KEY, JSON.stringify({ settings: state.settings, account: cfg.user }));
      Sync.store(cfg);
      location.reload();
      return true;
    }
    state.account = cfg.user;
    saveLocal();
    Sync.store(cfg);
    await syncNow();
    return true;
  }

  function renderSyncCard() {
    const el = $('#syncCard');
    if (!el) return;
    const cfg = Sync.load();
    let h = '';
    if (!cfg) {
      h = `<p>${esc(t('sync.intro'))}</p>
        <input class="search" id="tokenInput" type="text" placeholder="XXXX-XXXX-XXXX-XXXX" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false">
        <button class="btn primary block" id="syncConnect">${esc(t('sync.connect'))}</button>
        <p class="sync-err" id="syncMsg"></p>`;
    } else {
      const devices = Object.values(state.others).filter((d) => d.updated >= state.resetAt);
      h = `<p class="sync-ok">${esc(t('sync.connected', { user: cfg.user || '' }))}</p>
        <p class="hint">${esc(syncing ? t('sync.syncing') : cfg.lastSync ? t('sync.lastSync', { when: ago(cfg.lastSync) }) : t('sync.never'))}</p>
        ${cfg.error && !syncing ? `<p class="sync-err">⚠︎ ${esc(cfg.error)}</p>` : ''}
        <div class="sub-title">${esc(t('sync.devices'))}</div>
        <ul class="devices"><li><b>${esc(deviceName())}</b> <span>${esc(t('sync.thisDevice'))}</span></li>${devices.map((d) => `<li>${esc(d.name || t('sync.device'))} <span>${d.updated ? ago(d.updated) : ''}</span></li>`).join('')}</ul>
        <div class="sync-actions">
          <button class="btn" id="syncNowBtn" ${syncing ? 'disabled' : ''}>${esc(t('sync.now'))}</button>
          <button class="btn ghost" id="syncDisconnect">${esc(t('sync.disconnect'))}</button>
        </div>
        <details class="hint"><summary>${esc(t('sync.showCode'))}</summary><p>${esc(t('sync.codeHint'))}</p><p><code>${esc(cfg.code)}</code></p></details>`;
    }
    h += `<div class="sub-title">${esc(t('sync.asFile'))}</div>
      <div class="sync-actions">
        <button class="btn" id="exportBtn">${esc(t('sync.export'))}</button>
        <button class="btn" id="importBtn">${esc(t('sync.import'))}</button>
      </div>
      <input type="file" id="importFile" accept="application/json,.json" hidden>`;
    el.innerHTML = h;

    const on = (id, fn) => { const b = $('#' + id); if (b) b.addEventListener('click', fn); };
    on('syncConnect', async () => {
      const token = $('#tokenInput').value.trim();
      const msg = $('#syncMsg');
      if (!token) { msg.textContent = t('sync.needToken'); return; }
      $('#syncConnect').disabled = true;
      msg.textContent = t('sync.connecting');
      try {
        if (!(await loginWith(token))) { msg.textContent = ''; $('#syncConnect').disabled = false; }
      } catch (e) {
        msg.textContent = '⚠︎ ' + e.message;
        $('#syncConnect').disabled = false;
      }
    });
    on('syncNowBtn', () => syncNow());
    on('syncDisconnect', () => {
      if (!confirm(t('sync.disconnectConfirm'))) return;
      Sync.logout();
      renderSyncCard();
    });
    on('exportBtn', exportData);
    on('importBtn', () => $('#importFile').click());
    const f = $('#importFile');
    if (f) f.addEventListener('change', async () => {
      const file = f.files[0];
      if (!file) return;
      try {
        applyDoc(JSON.parse(await file.text()));
        save();
        renderStats();
        alert(t('sync.importOk'));
      } catch (e) {
        alert(t('sync.importFail', { msg: e.message }));
      }
    });
  }

  async function exportData() {
    const doc = buildDoc(null);
    const name = `${t('sync.fileName')}-${new Date().toISOString().slice(0, 10)}.json`;
    const blob = new Blob([JSON.stringify(doc, null, 1)], { type: 'application/json' });
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: t('sync.shareTitle') }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  // Beim Öffnen/Zurückkehren abgleichen, beim Verlassen sofort sichern
  document.addEventListener('visibilitychange', () => {
    if (!Sync.load()) return;
    if (document.visibilityState === 'visible') syncNow();
    else if (syncTimer) syncNow();
  });

  // ——— Schnittstelle für das Vokabel-Modul ———
  function addActivity(n) {
    const st = state.stats;
    st.days = st.days || {};
    const k = dayKey();
    st.days[k] = Math.max(0, (st.days[k] || 0) + n);
    state.statsUpdated = Date.now();
    mergedCache = null;
    renderScore();
  }
  function goalHtml() {
    const days = allStats().days || {};
    const goal = S().dailyGoal || 30;
    const today = days[dayKey()] || 0;
    return `<span class="goal ${today >= goal ? 'reached' : ''}">🎯 ${Math.min(today, goal)}/${goal}</span><span class="streak">🔥 ${dayStreak(days, goal)}</span>`;
  }
  // ——— Schmale Leiste oben im Tab „Üben“ ———
  // Eine Zeile statt vier gestapelter Karten: Heute · Duell · Rückblick · Freunde. Tippen öffnet das Detail darunter.
  function motivClose() { const w = $('#motiv'); if (w) { w.dataset.open = ''; motivSync(); } }
  function motivSync() {
    const w = $('#motiv');
    if (!w) return;
    const has = (id) => !!$(id) && $(id).children.length > 0;
    const duel = $('#motivDuel .duel-banner:not(.done)');
    const fl = $('#friendsLine');
    const vis = { duel: has('#motivDuel'), week: has('#motivWeekly'), friends: !!fl && !fl.classList.contains('hidden') && !!fl.firstChild };
    $('#chipDuel').classList.toggle('hidden', !vis.duel);
    $('#chipDuel').classList.toggle('alert', !!duel);
    $('#chipWeek').classList.toggle('hidden', !vis.week);
    $('#chipFriends').classList.toggle('hidden', !vis.friends);
    if (vis.friends) $('#chipFriendsN').textContent = fl.querySelectorAll('.avatar').length || '';
    const open = w.dataset.open || '';
    if (open && open !== 'today' && !vis[open]) w.dataset.open = '';
    ['today', 'duel', 'week', 'friends'].forEach((k) => {
      const b = $('#chip' + k[0].toUpperCase() + k.slice(1));
      const on = (w.dataset.open || '') === k;
      b.classList.toggle('on', on);
      b.setAttribute('aria-expanded', on);
    });
  }
  function motivWrap() {
    let w = $('#motiv');
    if (w) return w;
    w = document.createElement('div');
    w.id = 'motiv';
    w.dataset.open = '';
    w.innerHTML = `<div class="strip" id="strip">
        <button class="strip-b grow" id="chipToday" aria-expanded="false"><span class="s-ic" aria-hidden="true">📅</span><span class="s-t" id="chipTodayTxt"><b>Today</b></span><span class="s-chev" aria-hidden="true">⌄</span></button>
        <button class="strip-b hidden" id="chipDuel" aria-expanded="false" aria-label="Duels">⚔️<span class="s-lbl">Duel</span></button>
        <button class="strip-b hidden" id="chipWeek" aria-expanded="false" aria-label="Last week">📊<span class="s-lbl">Recap</span></button>
        <button class="strip-b hidden" id="chipFriends" aria-expanded="false" aria-label="Friends today">👥<span class="s-lbl" id="chipFriendsN"></span></button>
      </div>
      <div class="strip-panel" id="motivPanel"><div id="motivDuel"></div><div id="motivWeekly"></div><div id="motivToday"></div></div>`;
    $('#view-practice').prepend(w);
    const fl = document.createElement('div');
    fl.className = 'friends-line hidden';
    fl.id = 'friendsLine';
    $('#motivPanel').appendChild(fl);
    [['today', '#chipToday'], ['duel', '#chipDuel'], ['week', '#chipWeek'], ['friends', '#chipFriends']].forEach(([k, id]) =>
      $(id).addEventListener('click', () => { w.dataset.open = w.dataset.open === k ? '' : k; motivSync(); }));
    new MutationObserver(motivSync).observe($('#motivPanel'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    return w;
  }

  window.App = {
    get state() { return state; },
    S, $, esc, save, addActivity, goalHtml, startOfDay, inTime, t,
    conj, dayKey, dayStreak, allStats, renderScore, nextQuestion, renderStats, syncNow, renderPracticeSeg, openProfile, openSheet, motivWrap, motivClose,
    stripAccents,
    setTitle: (txt) => { $('#title').textContent = txt; },
    setBack: (on) => $('#backBtn').classList.toggle('hidden', !on),
    strip: stripAccents,
    dueCount: () => srsState(verbsForSet(S().verbSet)).due.length, // fällige Formen (Karte „Heute“)
    hasVerb: (inf) => !!DB[inf],
    openVerb: (inf, from) => openDetail(inf, from),
    currentTab: () => currentTab,
    needVocab: () => COURSE.needVocab(),
  };
  // Vokabeldaten nachgeladen: Statistik-Ansicht aktualisieren
  document.addEventListener('vocab-ready', () => { if (currentTab === 'stats') renderStats(); });

  // Flagge des aktiven Kurses in der Kopfzeile; Tippen öffnet die Kurswahl
  $('#courseFlag').textContent = COURSE.flag;
  $('#courseFlag').title = COURSE.name;
  $('#courseFlag').addEventListener('click', () => openProfile('settings', '#courseCard'));

  // iOS: Eingabefeld beim Fokussieren über die Tastatur scrollen
  document.addEventListener('focusin', (e) => {
    const el = e.target;
    if (!el.matches || !el.matches('input:not([type=file]):not([type=checkbox]), textarea, select') || document.body.classList.contains('vfit')) return;
    setTimeout(() => { try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (x) { /* egal */ } }, 320);
  });

  // ——— Start ———
  motivWrap();
  I18N.apply();
  saveLocal();
  renderVerbFilter();
  renderPracticeSeg();
  renderScore();
  setTab('practice');
  const invite = Sync.codeFromUrl();
  // welcome.js wird erst nach app.js geladen → erst nach dem Parsen aufrufen
  const welcome = (user) => {
    const go = () => { if (window.Welcome) window.Welcome.maybeShow({ user }); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  };
  if (invite) {
    const before = Sync.load();
    if (before && before.code === invite) { syncNow(); welcome(before.user); }
    else loginWith(invite)
      .then((ok) => { if (ok && !$('#view-stats').classList.contains('hidden')) renderStats(); if (ok) welcome(Sync.load()?.user || ''); })
      .catch((e) => { alert(t('sync.loginFail', { msg: e.message })); welcome(''); });
  } else {
    welcome('');
    if (Sync.load()) syncNow();
    else {
      // Lokaler Speicher leer (neues Home-Bildschirm-Icon, Safari hat aufgeräumt) → still per Cookie wieder anmelden
      Sync.restore().then((cfg) => { if (cfg && !Sync.load()) return loginWith(null, cfg); }).catch(() => {});
    }
  }

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    // Neue Version aktiv → einmal neu laden, damit sie sofort sichtbar ist
    const hadController = !!navigator.serviceWorker.controller;
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloading) return;
      reloading = true;
      if (Sync.load() && syncTimer) syncNow().finally(() => location.reload());
      else location.reload();
    });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        // Sprachpaket dieses Kurses offline vorhalten (der Service Worker cacht vorab nur den Kern)
        navigator.serviceWorker.ready.then((r) => r.active && r.active.postMessage({ cache: COURSE.files.concat(COURSE.vocabFile).map((f) => './' + f) }));
        // Beim Zurückkehren in die App nach Updates suchen
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
      })
      .catch(() => {});
  }
})();
