(function () {
  'use strict';
  const { conjugate, isInfinitive, stripAccents, TENSES, PERSONS, IMP_PERSONS } = window.Conj;
  const DB = window.VERBS;
  const Grammar = window.Grammar;
  const GROUP = Object.fromEntries(Grammar.GROUPS.map((g) => [g.id, g]));
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TENSE = Object.fromEntries(TENSES.map((t) => [t.id, t]));
  const isImp = (t) => t === 'imperativo' || t === 'imperativoNegativo';

  // ——— Speicher ———
  const STORE_KEY = 'conjuga:v1';
  const defaults = {
    settings: {
      tenses: ['presente', 'indefinido', 'imperfecto'],
      persons: [0, 1, 2, 3, 4, 5],
      verbSet: 'all',
      mode: 'single',
      accents: 'lenient',
      focusVerb: null,
    },
    favorites: [],
    stats: { total: { r: 0, w: 0 }, best: 0, byTense: {}, items: {} },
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

  let mergedCache = null;
  const saveLocal = () => { mergedCache = null; localStorage.setItem(STORE_KEY, JSON.stringify(state)); };
  const save = () => { saveLocal(); scheduleSync(); };
  const S = () => state.settings;

  // Lernstand aller Geräte zusammenführen (eigene Zählungen + die der anderen Geräte)
  function allStats() {
    if (mergedCache) return mergedCache;
    const others = Object.values(state.others).filter((d) => d && d.stats && d.updated >= state.resetAt);
    if (!others.length) return (mergedCache = state.stats);
    const m = { total: { r: 0, w: 0 }, best: 0, byTense: {}, items: {} };
    for (const s of [state.stats, ...others.map((d) => d.stats)]) {
      m.total.r += s.total?.r || 0;
      m.total.w += s.total?.w || 0;
      m.best = Math.max(m.best, s.best || 0);
      for (const [k, b] of Object.entries(s.byTense || {})) {
        const t = m.byTense[k] || (m.byTense[k] = { r: 0, w: 0 });
        t.r += b.r || 0; t.w += b.w || 0;
      }
      for (const [k, it] of Object.entries(s.items || {})) {
        const x = m.items[k];
        if (!x) { m.items[k] = { ...it }; continue; }
        x.r += it.r || 0; x.w += it.w || 0;
        if ((it.t || 0) > (x.t || 0)) { x.last = it.last; x.t = it.t; }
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
  const ALL_VERBS = Object.keys(DB).sort((a, b) => a.localeCompare(b, 'es'));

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
    document.querySelectorAll('.view').forEach((v) => v.classList.add('hidden'));
    $('#view-' + view).classList.remove('hidden');
    $('#backBtn').classList.toggle('hidden', view !== 'detail');
    $('#settingsBtn').classList.toggle('hidden', view !== 'practice');
    $('#title').textContent = { practice: 'Üben', verbs: 'Verben', detail: 'Konjugation', grammar: 'Grammatik', stats: 'Statistik' }[view];
    window.scrollTo(0, 0);
  }
  function setTab(tab) {
    currentTab = tab;
    document.querySelectorAll('.tabbar button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    show(tab);
    if (tab === 'verbs') renderVerbList();
    if (tab === 'stats') renderStats();
    if (tab === 'grammar') renderGrammar();
    if (tab === 'practice') { renderFocusBanner(); if (!current) nextQuestion(); }
  }
  document.querySelectorAll('.tabbar button').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
  const scrollPos = {};
  $('#backBtn').addEventListener('click', () => {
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
    if (isImp(tense)) ps = ps.filter((p) => p !== 0);
    return ps.length ? ps : isImp(tense) ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5];
  }

  function nextQuestion() {
    const verbs = verbsForSet(S().verbSet);
    const body = $('#qBody');
    $('#feedback').innerHTML = '';
    if (!verbs.length) {
      current = null;
      $('#qTense').textContent = '';
      $('#qVerb').textContent = 'Keine Verben';
      $('#qDe').textContent = 'Markiere Verben unter „Verben“ mit ☆ als Favorit oder wähle eine andere Verbauswahl.';
      body.innerHTML = '';
      $('#checkBtn').disabled = true;
      return;
    }
    $('#checkBtn').disabled = false;
    const tenses = S().tenses;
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
    current = { verb, tense, persons: single ? [person] : allowedPersons(tense), answered: false };
    lastKey = `${verb}|${tense}|${person}`;
    renderQuestion();
  }

  function renderQuestion() {
    const { verb, tense, persons } = current;
    const c = conj(verb);
    const t = TENSE[tense];
    $('#qTense').innerHTML = `${esc(t.name)}<small>${esc(t.de)}</small>`;
    $('#qVerb').textContent = verb;
    $('#qDe').textContent = c.de || '';
    const labels = isImp(tense) ? IMP_PERSONS : PERSONS;
    const placeholder = tense === 'imperativoNegativo' ? 'no …' : c.reflexive && !isImp(tense) ? 'me / te / se …' : 'Form eingeben';
    const inputAttrs = `class="answer" type="text" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" lang="es"`;
    let html = '';
    if (S().mode === 'single') {
      html = `<div class="quiz-person"><b>${esc(labels[persons[0]])}</b></div>`;
      if (c.reflexive) html += `<div class="refl-note">Reflexiv – Pronomen mitschreiben (z. B. „me levanto“, „levántate“)</div>`;
      html += `<input ${inputAttrs} enterkeyhint="go" id="answer0" placeholder="${esc(placeholder)}">`;
    } else {
      if (c.reflexive) html += `<div class="refl-note">Reflexiv – Pronomen mitschreiben</div>`;
      html += '<div class="table-quiz">';
      persons.forEach((p, i) => {
        const last = i === persons.length - 1;
        html += `<label for="answer${i}">${esc(labels[p])}</label><input ${inputAttrs} enterkeyhint="${last ? 'go' : 'next'}" id="answer${i}">`;
        html += `<div class="solution hidden" id="sol${i}"></div>`;
      });
      html += '</div>';
    }
    $('#qBody').innerHTML = html;
    $('#checkBtn').textContent = 'Prüfen';
    $('#revealBtn').classList.remove('hidden');
    const first = $('#answer0');
    first.focus({ preventScroll: true });
    lastInput = first;
  }

  function judge(input, verb, tense, person) {
    const c = conj(verb);
    const expected = c.tenses[tense][person];
    const alts = (c.alternatives[tense] || [])[person] || [];
    const norm = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');
    const a = norm(input);
    const all = [expected, ...alts];
    if (all.some((e) => norm(e) === a)) return { res: 'ok', expected };
    if (a && all.some((e) => stripAccents(norm(e)) === stripAccents(a))) return { res: 'accent', expected };
    return { res: 'bad', expected };
  }

  function record(verb, tense, person, correct) {
    const st = state.stats;
    const key = `${verb}|${tense}|${person}`;
    const it = st.items[key] || (st.items[key] = { r: 0, w: 0, last: null });
    it[correct ? 'r' : 'w']++;
    it.last = correct;
    it.t = Date.now();
    state.statsUpdated = it.t;
    const bt = st.byTense[tense] || (st.byTense[tense] = { r: 0, w: 0 });
    bt[correct ? 'r' : 'w']++;
    st.total[correct ? 'r' : 'w']++;
    if (correct) { session.r++; session.streak++; } else { session.w++; session.streak = 0; }
    st.best = Math.max(st.best || 0, session.streak);
    save();
    renderScore();
  }

  function renderScore() {
    $('#scoreOk').textContent = `✓ ${session.r}`;
    $('#scoreBad').textContent = `✗ ${session.w}`;
    $('#scoreStreak').textContent = `🔥 ${session.streak}`;
  }

  function check(reveal = false) {
    if (!current) return;
    if (current.answered) return nextQuestion();
    current.answered = true;
    const lenient = S().accents === 'lenient';
    const fb = $('#feedback');
    const { verb, tense, persons } = current;
    let allOk = true;
    const msgs = [];
    persons.forEach((p, i) => {
      const inp = $('#answer' + i);
      const r = judge(reveal ? '' : inp.value, verb, tense, p);
      const correct = r.res === 'ok' || (r.res === 'accent' && lenient);
      inp.classList.add(r.res === 'ok' ? 'ok' : r.res === 'accent' ? (lenient ? 'warn' : 'bad') : 'bad');
      if (!correct) allOk = false;
      record(verb, tense, p, correct);
      if (S().mode === 'single') {
        if (r.res === 'ok') msgs.push(`<span class="ok">¡Correcto!</span>`);
        else if (r.res === 'accent') msgs.push(`<span class="warn">${lenient ? 'Fast – ' : 'Akzent falsch: '}</span> richtig ist <span class="sol">${esc(r.expected)}</span>`);
        else msgs.push(`<span class="bad">${reveal ? 'Lösung:' : 'Leider falsch.'}</span> Richtig: <span class="sol">${esc(r.expected)}</span>`);
      } else if (r.res !== 'ok') {
        const sol = $('#sol' + i);
        sol.textContent = r.expected;
        sol.className = 'solution ' + (r.res === 'accent' ? 'warn' : 'bad');
      }
    });
    if (S().mode !== 'single') {
      const n = persons.filter((p, i) => $('#answer' + i).classList.contains('ok') || ($('#answer' + i).classList.contains('warn'))).length;
      msgs.push(allOk ? `<span class="ok">¡Perfecto! Alle ${n} richtig.</span>` : `<span class="${n ? 'warn' : 'bad'}">${n} von ${persons.length} richtig</span>`);
    }
    fb.innerHTML = msgs.join('<br>');
    $('#checkBtn').textContent = 'Weiter';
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
    if (!current.answered && S().mode !== 'single') {
      const next = $('#answer' + (idx + 1));
      if (next) { next.focus(); return; }
    }
    check();
  });

  // Akzent-Tasten: Fokus im Eingabefeld behalten, damit die iPhone-Tastatur offen bleibt
  let lastInput = null;
  $('#qBody').addEventListener('focusin', (e) => { if (e.target.matches('.answer')) lastInput = e.target; });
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
    const label = f || (grp ? grp.name : null);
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
  function segmented(el, options, value, onChange) {
    el.innerHTML = '';
    options.forEach(([v, label]) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.className = v === value ? 'on' : '';
      b.addEventListener('click', () => { onChange(v); renderSettings(); });
      el.appendChild(b);
    });
  }
  const BASE_SETS = [['all', 'Alle'], ['irregular', 'Unregelmäßig'], ['regular', 'Regelmäßig'], ['reflexive', 'Reflexiv'], ['favorites', '★ Favoriten']];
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
    TENSES.forEach((t) => {
      if (t.mood !== mood) {
        mood = t.mood;
        const g = document.createElement('div');
        g.className = 'tense-group';
        g.textContent = mood;
        tc.appendChild(g);
        wrap = document.createElement('div');
        wrap.className = 'chips wrap';
        tc.appendChild(wrap);
      }
      let label = t.name.replace('Pretérito ', '').replace(' de subjuntivo', '').replace('Imperativo ', '');
      label = label[0].toUpperCase() + label.slice(1);
      wrap.appendChild(chip(label, s.tenses.includes(t.id), () => { toggleIn(s.tenses, t.id); renderSettings(); }));
    });
    const pc = $('#personChips');
    pc.innerHTML = '';
    ['yo', 'tú', 'él/ella/Ud.', 'nosotros', 'vosotros', 'ellos/Uds.'].forEach((label, i) => {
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
        h.textContent = 'Sonderfälle · ' + cat;
        vc.appendChild(h);
        row = document.createElement('div');
        row.className = 'chips wrap';
        vc.appendChild(row);
      }
      row.appendChild(chip(g.name, s.verbSet === 'group:' + g.id && !s.focusVerb, pickSet('group:' + g.id)));
    });
    segmented($('#modeSeg'), [['single', 'Einzelform'], ['table', 'Ganze Tabelle']], s.mode, (v) => (s.mode = v));
    segmented($('#accentSeg'), [['lenient', 'Tolerant'], ['strict', 'Streng']], s.accents, (v) => (s.accents = v));
    save();
  }
  document.querySelector('.quick').addEventListener('click', (e) => {
    const p = e.target.dataset.preset;
    if (!p) return;
    S().tenses = p === 'all' ? TENSES.map((t) => t.id) : ['presente', 'indefinido', 'imperfecto'];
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
    if (JSON.stringify(S()) !== settingsSnapshot) nextQuestion();
  }
  $('#settingsBtn').addEventListener('click', openSheet);
  $('#sheetDone').addEventListener('click', closeSheet);
  $('#sheetBackdrop').addEventListener('click', closeSheet);

  // ═════════════════ VERBEN ═════════════════
  let verbFilter = 'all';
  function renderVerbFilter() {
    const el = $('#verbFilter');
    el.innerHTML = '';
    const opts = BASE_SETS.concat(Grammar.GROUPS.filter((g) => g.id !== 'reflexive').map((g) => ['group:' + g.id, g.name]));
    opts.forEach(([v, l]) => {
      el.appendChild(chip(l, verbFilter === v, () => { verbFilter = v; renderVerbFilter(); renderVerbList(); }));
    });
  }
  function renderVerbList() {
    const q = stripAccents($('#search').value.trim().toLowerCase());
    let list = verbFilter === 'favorites' ? state.favorites.slice().sort((a, b) => a.localeCompare(b, 'es')) : ALL_VERBS;
    if (verbFilter === 'irregular') list = list.filter((v) => conj(v).irregular);
    if (verbFilter === 'regular') list = list.filter((v) => !conj(v).irregular);
    if (verbFilter === 'reflexive') list = list.filter((v) => conj(v).reflexive);
    if (verbFilter.startsWith('group:')) list = members(verbFilter.slice(6));
    if (q) {
      const starts = [], contains = [];
      list.forEach((v) => {
        const inf = stripAccents(v), de = stripAccents((DB[v]?.de || '').toLowerCase());
        if (inf.startsWith(q)) starts.push(v);
        else if (inf.includes(q) || de.includes(q)) contains.push(v);
      });
      list = starts.concat(contains);
    }
    const ul = $('#verbList');
    let html = '';
    const raw = $('#search').value.trim().toLowerCase();
    if (raw && isInfinitive(raw) && !DB[raw]) {
      html += `<li data-verb="${esc(raw)}"><div class="main"><div class="inf">${esc(raw)}</div><div class="de">Nicht in der Liste – nach den Regeln konjugieren</div></div><span>›</span></li>`;
    }
    list.forEach((v) => {
      const c = conj(v);
      const fav = state.favorites.includes(v);
      html += `<li data-verb="${esc(v)}"><div class="main"><div class="inf">${esc(v)} ${fav ? '<span class="fav">★</span>' : ''}</div><div class="de">${esc(c.de || '')}</div></div>${c.irregular ? '<span class="badge irr">unregelm.</span>' : ''}</li>`;
    });
    if (!html) html = `<div class="empty">${verbFilter === 'favorites' && !state.favorites.length ? 'Noch keine Favoriten. Öffne ein Verb und tippe auf ☆.' : 'Kein Verb gefunden.'}</div>`;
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
    $('#dDe').textContent = c.de || '';
    updateStar();
    $('#dMeta').innerHTML =
      `<span>Partizip: <b class="${c.participio !== reg.participio ? 'irr' : ''}">${esc(c.participio)}</b></span>` +
      `<span>Gerundium: <b class="${c.gerundio !== reg.gerundio ? 'irr' : ''}">${esc(c.gerundio)}</b></span>` +
      (c.irregular ? '<span class="badge irr">unregelmäßig</span>' : '<span class="badge">regelmäßig</span>') +
      groupsOfVerb(inf).filter((id) => !id.startsWith('reg-')).map((id) => `<button class="group-tag" data-group="${id}">${esc(GROUP[id].name)}</button>`).join('') +
      (c.known ? '' : '<div class="unknown-note">Dieses Verb ist nicht in der Liste und wurde nach den Standardregeln konjugiert. Unregelmäßigkeiten können fehlen.</div>');
    let html = '';
    let mood = '';
    TENSES.forEach((t) => {
      if (t.mood !== mood) {
        if (mood) html += '</div>';
        mood = t.mood;
        html += `<div class="mood">${esc(mood)}</div><div class="tables">`;
      }
      const labels = isImp(t.id) ? IMP_PERSONS : PERSONS;
      html += `<div class="tense-card"><h4>${esc(t.name)}</h4><div class="sub">${esc(t.de)}</div><table>`;
      c.tenses[t.id].forEach((f, i) => {
        if (f == null) return;
        const irr = f !== reg.tenses[t.id][i];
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
  const SHORT_P = ['yo', 'tú', 'él/ella', 'nosotros', 'vosotros', 'ellos'];
  const SHORT_IMP = [null, 'tú', 'usted', 'nosotros', 'vosotros', 'ustedes'];
  const COMPOUND = ['perfecto', 'pluscuamperfecto', 'futuroPerfecto', 'condicionalPerfecto', 'subjuntivoPerfecto'];

  // Stamm/Endung trennen: gemeinsamer Anfang aller Formen = Stamm
  function markEndings(forms, compound) {
    if (compound) return forms.map((f) => (f == null ? null : `<span class="end">${esc(f.split(' ')[0])}</span> ${esc(f.split(' ').slice(1).join(' '))}`));
    const fs = forms.filter(Boolean);
    let p = fs[0];
    for (const f of fs) while (!f.startsWith(p)) p = p.slice(0, -1);
    return forms.map((f) => (f == null ? null : esc(f.slice(0, p.length)) + `<span class="end">${esc(f.slice(p.length))}</span>`));
  }

  function endingsTable(tid) {
    const verbs = ['hablar', 'comer', 'vivir'];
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
    TENSES.forEach((t) => {
      const info = Grammar.TENSE_INFO[t.id];
      if (t.mood !== mood) { mood = t.mood; h += `<div class="gcat">${esc(mood)}</div>`; }
      const key = 't:' + t.id;
      h += `<details class="gcard" data-key="${key}" ${openCards.has(key) ? 'open' : ''}>
        <summary><div><b>${esc(t.name)}</b><span class="sub">${esc(t.de)}</span></div></summary>
        <div class="gbody">
          <p><span class="label">Bildung:</span> ${info.form}</p>
          ${endingsTable(t.id)}
          <p><span class="label">Verwendung:</span> ${info.use}</p>
          ${info.signal ? `<p><span class="label">Signalwörter:</span> <i>${info.signal}</i></p>` : ''}
          <ul class="ex">${info.examples.map((e) => `<li>${e}</li>`).join('')}</ul>
          ${(info.notes || []).map((n) => `<div class="note">${n}</div>`).join('')}
          ${info.groups.length ? `<div class="sub-title">Sonderfälle in dieser Zeit</div><div class="chips wrap">${info.groups.map((g) => `<button class="group-tag" data-group="${g}">${esc(GROUP[g].name)}</button>`).join('')}</div>` : ''}
          <button class="btn primary block" data-practice-tense="${t.id}">Diese Zeit üben</button>
        </div>
      </details>`;
    });
    return h;
  }

  function groupsHtml() {
    let h = '<p class="hint">Verben mit denselben Besonderheiten. Tippe auf ein Verb für die komplette Konjugation. <span class="irr">Rot</span> = weicht vom Grundmuster ab.</p>', cat = '';
    Grammar.GROUPS.forEach((g) => {
      if (g.cat !== cat) { cat = g.cat; h += `<div class="gcat">${esc(cat)}</div>`; }
      const key = 'g:' + g.id;
      const list = members(g.id);
      h += `<details class="gcard" id="group-${g.id}" data-key="${key}" ${openCards.has(key) ? 'open' : ''}>
        <summary><div><b>${esc(g.name)}</b><span class="sub">${esc(g.short)} · ${list.length} Verben</span></div></summary>
        <div class="gbody">
          <p>${g.desc}</p>
          <div class="ex-grid ${g.examples.length === 1 ? 'one' : ''}">${g.examples.map(([v, t]) => exampleCard(v, t)).join('')}</div>
          <div class="sub-title">Alle Verben dieser Gruppe</div>
          <div class="chips wrap">${list.map((v) => `<button class="chip small" data-verb="${esc(v)}">${esc(v)}${g.show ? ` <span>· ${esc(g.show(conj(v)))}</span>` : ''}</button>`).join('')}</div>
          <button class="btn primary block" data-practice-group="${g.id}">Diese Gruppe üben</button>
        </div>
      </details>`;
    });
    return h;
  }

  function renderGrammar() {
    const seg = $('#grammarSeg');
    seg.innerHTML = '';
    [['tenses', 'Zeitformen'], ['groups', 'Sonderfälle']].forEach(([v, l]) => {
      const b = document.createElement('button');
      b.textContent = l;
      b.className = v === grammarMode ? 'on' : '';
      b.addEventListener('click', () => { grammarMode = v; renderGrammar(); window.scrollTo(0, 0); });
      seg.appendChild(b);
    });
    $('#grammarBody').innerHTML = grammarMode === 'tenses' ? tensesHtml() : groupsHtml();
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

  // ═════════════════ STATISTIK ═════════════════
  function renderStats() {
    const st = allStats();
    const total = st.total.r + st.total.w;
    const pct = (r, w) => (r + w ? Math.round((r / (r + w)) * 100) : 0);
    let html = `<div class="stat-grid">
      <div class="stat"><div class="v">${total}</div><div class="l">Antworten</div></div>
      <div class="stat"><div class="v">${pct(st.total.r, st.total.w)}%</div><div class="l">richtig</div></div>
      <div class="stat"><div class="v">${st.best || 0}</div><div class="l">beste Serie</div></div>
    </div>`;
    const tenseRows = TENSES.filter((t) => st.byTense[t.id]);
    if (tenseRows.length) {
      html += '<div class="section-title">Nach Zeitform</div><div class="bars">';
      tenseRows.forEach((t) => {
        const b = st.byTense[t.id];
        const p = pct(b.r, b.w);
        html += `<div class="bar-row"><span>${esc(t.name)}</span><span class="n">${p}% · ${b.r + b.w}</span><div class="bar"><i style="width:${p}%"></i></div></div>`;
      });
      html += '</div>';
    }
    const mistakes = Object.entries(st.items)
      .filter(([, it]) => it.w > 0)
      .sort((a, b) => (b[1].last === false) - (a[1].last === false) || b[1].w - b[1].r - (a[1].w - a[1].r) || b[1].w - a[1].w)
      .slice(0, 20);
    if (mistakes.length) {
      html += '<div class="section-title">Häufigste Fehler</div><ul class="mistakes">';
      mistakes.forEach(([k, it]) => {
        const [v, t, p] = k.split('|');
        const c = conj(v);
        if (!c || !c.tenses[t]) return;
        const labels = isImp(t) ? IMP_PERSONS : PERSONS;
        html += `<li><div><b>${esc(c.tenses[t][p])}</b><div class="meta">${esc(v)} · ${esc(TENSE[t].name)} · ${esc(labels[p])}</div></div><span class="cnt">${it.w}✗ ${it.r}✓</span></li>`;
      });
      html += '</ul>';
    }
    if (!total) html += '<div class="empty">Noch keine Daten – leg im Tab „Üben“ los!</div>';
    html += '<div class="section-title">Sicherung & Synchronisierung</div><div class="card sync-card" id="syncCard"></div>';
    if (total) html += '<button class="danger" id="resetStats">Statistik zurücksetzen</button>';
    $('#view-stats').innerHTML = html;
    renderSyncCard();
    const r = $('#resetStats');
    if (r) r.addEventListener('click', () => {
      const synced = !!Sync.load();
      if (!confirm(synced ? 'Gesamte Statistik löschen – auf allen verbundenen Geräten?' : 'Gesamte Statistik löschen?')) return;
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

  // ═════════════════ SYNCHRONISIERUNG ═════════════════
  const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=Conjuga%20Sync';

  function deviceName() {
    const ua = navigator.userAgent;
    let n = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad'
      : /Macintosh/.test(ua) ? (navigator.maxTouchPoints > 1 ? 'iPad' : 'Mac')
      : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows-PC' : 'Computer';
    const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    return n + (standalone ? ' (App)' : ' (Browser)');
  }

  // Dokument für das Gist bauen: anderer Geräte-Stand + eigener Stand
  function buildDoc(remote) {
    const doc = remote ? structuredClone(remote) : {};
    doc.app = 'conjuga';
    doc.version = 1;
    doc.devices = doc.devices || {};
    for (const [id, d] of Object.entries(state.others)) {
      if (!doc.devices[id] || (doc.devices[id].updated || 0) < (d.updated || 0)) doc.devices[id] = d;
    }
    doc.devices[state.deviceId] = { name: deviceName(), updated: state.statsUpdated, stats: state.stats };
    doc.resetAt = Math.max(doc.resetAt || 0, state.resetAt);
    for (const [id, d] of Object.entries(doc.devices)) {
      if (id !== state.deviceId && (d.updated || 0) < doc.resetAt) delete doc.devices[id];
    }
    if (state.favUpdated >= (doc.favUpdated || 0)) {
      doc.favorites = state.favorites.slice();
      doc.favUpdated = state.favUpdated;
    }
    return doc;
  }

  // Fremdes Dokument (Gist oder importierte Datei) übernehmen
  function applyDoc(doc) {
    if (!doc || typeof doc !== 'object') throw new Error('Ungültige Datei');
    if ((doc.resetAt || 0) > state.resetAt) {
      state.resetAt = doc.resetAt;
      state.others = {};
      if (state.statsUpdated < doc.resetAt) state.stats = structuredClone(defaults.stats);
    }
    for (const [id, d] of Object.entries(doc.devices || {})) {
      if (id === state.deviceId || !d || !d.stats || (d.updated || 0) < state.resetAt) continue;
      if (!state.others[id] || (state.others[id].updated || 0) <= (d.updated || 0)) state.others[id] = d;
    }
    if ((doc.favUpdated || 0) > state.favUpdated && Array.isArray(doc.favorites)) {
      state.favorites = doc.favorites.slice();
      state.favUpdated = doc.favUpdated;
    }
    saveLocal();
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
      const remote = await Sync.read(cfg);
      applyDoc(remote);
      const doc = buildDoc(remote);
      if (JSON.stringify(doc) !== JSON.stringify(remote)) await Sync.write(cfg, doc);
      cfg.lastSync = Date.now();
      cfg.error = null;
    } catch (e) {
      cfg.error = e.message;
    }
    Sync.store(cfg);
    syncing = false;
    refreshAfterSync();
    if (syncAgain) { syncAgain = false; syncNow(); }
  }
  function refreshAfterSync() {
    if (!$('#view-stats').classList.contains('hidden')) renderStats();
    else if (!$('#view-verbs').classList.contains('hidden')) renderVerbList();
  }

  function ago(ts) {
    const s = Math.round((Date.now() - ts) / 1000);
    if (s < 60) return 'gerade eben';
    if (s < 3600) return `vor ${Math.round(s / 60)} Min.`;
    if (s < 86400) return `vor ${Math.round(s / 3600)} Std.`;
    return new Date(ts).toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function renderSyncCard() {
    const el = $('#syncCard');
    if (!el) return;
    const cfg = Sync.load();
    let h = '';
    if (!cfg) {
      h = `<p>Sichert deinen Lernstand automatisch in deinem GitHub-Konto und gleicht ihn zwischen deinen Geräten ab (z. B. iPhone und Mac).</p>
        <ol class="steps">
          <li><a href="${TOKEN_URL}" target="_blank" rel="noopener">Token auf GitHub erstellen</a> – die Berechtigung „gist“ ist schon ausgewählt.</li>
          <li>Bei <b>Expiration</b> „No expiration“ wählen, dann unten <b>Generate token</b>.</li>
          <li>Token kopieren (beginnt mit <code>ghp_</code>) und hier einfügen:</li>
        </ol>
        <input class="search" id="tokenInput" type="text" placeholder="ghp_…" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false">
        <button class="btn primary block" id="syncConnect">Verbinden</button>
        <p class="sync-err" id="syncMsg"></p>`;
    } else {
      const devices = Object.values(state.others).filter((d) => d.updated >= state.resetAt);
      h = `<p class="sync-ok">✓ Verbunden mit GitHub (${esc(cfg.login || '')})</p>
        <p class="hint">${syncing ? 'Synchronisiere …' : cfg.lastSync ? 'Zuletzt synchronisiert: ' + ago(cfg.lastSync) : 'Noch nicht synchronisiert'}</p>
        ${cfg.error && !syncing ? `<p class="sync-err">⚠︎ ${esc(cfg.error)}</p>` : ''}
        <div class="sub-title">Geräte</div>
        <ul class="devices"><li><b>${esc(deviceName())}</b> <span>dieses Gerät</span></li>${devices.map((d) => `<li>${esc(d.name || 'Gerät')} <span>${d.updated ? ago(d.updated) : ''}</span></li>`).join('')}</ul>
        <div class="sync-actions">
          <button class="btn" id="syncNowBtn" ${syncing ? 'disabled' : ''}>Jetzt synchronisieren</button>
          <button class="btn ghost" id="syncDisconnect">Trennen</button>
        </div>`;
    }
    h += `<div class="sub-title">Als Datei</div>
      <div class="sync-actions">
        <button class="btn" id="exportBtn">Exportieren</button>
        <button class="btn" id="importBtn">Importieren</button>
      </div>
      <input type="file" id="importFile" accept="application/json,.json" hidden>`;
    el.innerHTML = h;

    const on = (id, fn) => { const b = $('#' + id); if (b) b.addEventListener('click', fn); };
    on('syncConnect', async () => {
      const token = $('#tokenInput').value.trim();
      const msg = $('#syncMsg');
      if (!token) { msg.textContent = 'Bitte zuerst den Token einfügen.'; return; }
      $('#syncConnect').disabled = true;
      msg.textContent = 'Verbinde …';
      try {
        const { existing } = await Sync.connect(token, buildDoc(null));
        await syncNow();
        if (existing) alert('Verbunden. Der vorhandene Lernstand deiner anderen Geräte wurde übernommen.');
      } catch (e) {
        Sync.store(null);
        msg.textContent = '⚠︎ ' + e.message;
        $('#syncConnect').disabled = false;
      }
    });
    on('syncNowBtn', () => syncNow());
    on('syncDisconnect', () => {
      if (!confirm('Synchronisierung auf diesem Gerät beenden? Deine Daten bleiben hier und im GitHub-Gist erhalten.')) return;
      Sync.store(null);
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
        alert('Import erfolgreich. Der Lernstand wurde zusammengeführt.');
      } catch (e) {
        alert('Import fehlgeschlagen: ' + e.message);
      }
    });
  }

  async function exportData() {
    const doc = buildDoc(null);
    const name = `conjuga-sicherung-${new Date().toISOString().slice(0, 10)}.json`;
    const blob = new Blob([JSON.stringify(doc, null, 1)], { type: 'application/json' });
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Conjuga-Sicherung' }); return; } catch (e) { if (e.name === 'AbortError') return; }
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

  // ——— Start ———
  saveLocal();
  renderVerbFilter();
  renderScore();
  setTab('practice');
  if (Sync.load()) syncNow();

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
        // Beim Zurückkehren in die App nach Updates suchen
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
      })
      .catch(() => {});
  }
})();
