(function () {
  'use strict';
  // Üben: Fragenauswahl (Wiederholen = Spaced Repetition, Frei), Prüfen/Bewerten, Konjugationstabelle, Tagesziel-Anzeige.
  const K = window.AppCore;
  const { Conj, COURSE } = window;
  const { conjugate, stripAccents, PERSONS, IMP_PERSONS } = Conj;
  const { IMP_TENSES, COMPOUND } = Conj;
  const { $, esc, t, TENSE, isImp, GROUP, meaning, MIN, DAY, conj, ALL_VERBS, members, srsOf, startOfDay, dayKey, inTime, ivLabel, dayStreak } = K;
  const { state, S, save, saveLocal, allStats } = K;
  let current = null; // { verb, tense, persons:[...], answered }
  let session = { r: 0, w: 0, streak: 0 };
  let lastKey = '';

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  // Gibt es die Form? (defektive Verben wie soler haben z. B. kein Futur)
  const formExists = (v, t, p) => { const c = conj(v); return !!(c && c.tenses[t] && c.tenses[t][p] != null); };
  // Spanisch, „Only irregular forms“: bei „Irregular“, einzeln ausgewählten Verben und „Practice this verb“ nur Formen abfragen,
  // die wirklich vom (Rechtschreib-)Grundmuster abweichen – bei tener also tengo, tuve, tendré, aber nicht tenía.
  // Regelmäßige Verben in der Auswahl werden normal abgefragt.
  const irrOnly = () => !!Conj.orthoOf && S().irrOnly !== false && (!!S().focusVerb || S().verbSet === 'irregular' || S().verbSet === 'custom');
  const orthoCache = new Map();
  function isIrrForm(v, t, p) {
    const c = conj(v);
    if (!c || !c.irregular) return true; // regelmäßiges Verb: alle Formen
    if (!orthoCache.has(v)) orthoCache.set(v, Conj.orthoOf(v, window.VERBS));
    const o = orthoCache.get(v);
    return !!(o && o.tenses[t] && c.tenses[t][p] !== o.tenses[t][p]);
  }
  // Wird diese Form abgefragt? (gibt es sie – soler hat z. B. kein Futur – und passt sie zu „Only irregular forms“)
  const hasForm = (v, t, p) => formExists(v, t, p) && (!irrOnly() || isIrrForm(v, t, p));

  function allowedPersons(tense) {
    let ps = S().persons.slice();
    const all = [0, 1, 2, 3, 4, 5].filter((p) => !isImp(tense) || IMP_PERSONS[p] != null);
    ps = ps.filter((p) => all.includes(p));
    return ps.length ? ps : all;
  }

  // ——— Spaced Repetition ———
  const LEARN_MS = 2 * MIN; // falsche Antwort: nach kurzer Zeit nochmal
  let extraNew = 0;
  function verbsForSet(set) {
    if (S().focusVerb) return [S().focusVerb];
    if (set && set.startsWith('group:')) return members(set.slice(6));
    switch (set) {
      case 'irregular': return ALL_VERBS.filter((v) => conj(v).irregular);
      case 'regular': return ALL_VERBS.filter((v) => !conj(v).irregular);
      case 'reflexive': return ALL_VERBS.filter((v) => conj(v).reflexive);
      case 'favorites': return state.favorites.length ? state.favorites.slice() : [];
      case 'custom': return (S().customVerbs || []).filter((v) => conj(v)); // Spanisch: einzeln ausgewählte Verben
      default: return ALL_VERBS;
    }
  }

  function srsState(verbs) {
    const vset = new Set(verbs), tenses = S().tenses, now = Date.now(), today = startOfDay();
    const items = allStats().items;
    const due = [], soon = [];
    let nextDue = Infinity, newToday = 0;
    for (const [k, it] of Object.entries(items)) {
      if ((it.f || 0) >= today) newToday++;
      const [v, t, p] = k.split('|');
      if (!vset.has(v) || !tenses.includes(t) || !allowedPersons(t).includes(+p) || !TENSE[t] || !hasForm(v, t, +p)) continue;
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
      if (!items[k] && hasForm(v, t, p)) return k;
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
  // Wirksame Übungsart: im einfachen Modus immer „Review“ (der gespeicherte Modus bleibt unverändert und gilt wieder, wenn der Modus ausgeschaltet wird)
  const pmode = () => (window.Theme && window.Theme.getSimple && window.Theme.getSimple() ? 'srs' : S().practiceMode);
  function renderSrsInfo(st) {
    const el = $('#srsInfo');
    if (pmode() === 'free' || !st) { el.textContent = ''; return; }
    el.textContent = t('practice.srsInfo', { due: st.due.length, n: st.newLeft });
  }
  // Review · Free + Menü „More“ (Gaps, Listen, Race, Mistakes …) – so bleibt die Leiste auf 375 px lesbar
  let modeMenuOpen = false;
  function renderPracticeSeg() {
    const seg = $('#practiceSeg');
    seg.innerHTML = '';
    const core = [['srs', t('practice.srs')], ['free', t('practice.free')]];
    const more = window.Exercises ? window.Exercises.modes() : []; // Lückensätze, Hören, Race, Mistakes
    const all = core.concat(more);
    const cur = all.some(([v]) => v === pmode()) ? pmode() : 'srs';
    const pick = (v) => { modeMenuOpen = false; S().practiceMode = v; save(); renderPracticeSeg(); nextQuestion(); };
    core.forEach(([v, l]) => {
      const b = document.createElement('button');
      b.textContent = l;
      b.className = cur === v ? 'on' : '';
      b.addEventListener('click', () => pick(v));
      seg.appendChild(b);
    });
    if (!more.length) return;
    const extra = more.find(([v]) => v === cur);
    const mb = document.createElement('button');
    mb.id = 'modeMore';
    mb.className = 'mode-more' + (extra ? ' on' : '');
    mb.setAttribute('aria-haspopup', 'listbox');
    mb.setAttribute('aria-expanded', modeMenuOpen);
    mb.innerHTML = `${esc(extra ? extra[1] : t('practice.more'))} <span aria-hidden="true">▾</span>`;
    mb.addEventListener('click', (e) => { e.stopPropagation(); modeMenuOpen = !modeMenuOpen; renderPracticeSeg(); });
    seg.appendChild(mb);
    if (modeMenuOpen) {
      const m = document.createElement('div');
      m.className = 'mode-menu';
      m.setAttribute('role', 'listbox');
      m.innerHTML = more.map(([v, l]) => `<button role="option" data-mode="${esc(v)}" aria-selected="${v === cur}" class="${v === cur ? 'on' : ''}">${esc(l)}</button>`).join('');
      m.addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) pick(b.dataset.mode); });
      seg.appendChild(m);
    }
  }
  document.addEventListener('click', (e) => { if (modeMenuOpen && !e.target.closest('#practiceSeg')) { modeMenuOpen = false; renderPracticeSeg(); } });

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
    const ex = window.Exercises && window.Exercises.handles(pmode());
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
    if (!verbs.some((v) => tenses.some((tn) => allowedPersons(tn).some((p) => hasForm(v, tn, p))))) {
      current = null;
      $('#qTense').textContent = '';
      $('#qVerb').textContent = t('practice.noVerbs');
      $('#qDe').textContent = t(irrOnly() ? 'practice.noIrrForms' : 'practice.noFormsHint');
      body.innerHTML = '';
      $('#checkBtn').disabled = true;
      return;
    }

    if (pmode() !== 'free') {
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
          return it.last === false && verbs.includes(v) && tenses.includes(t) && allowedPersons(t).includes(+p) && k !== lastKey && hasForm(v, t, +p);
        })
      : [];
    if (weak.length) {
      [verb, tense, person] = pick(weak)[0].split('|');
      person = +person;
    } else {
      // zufällig ziehen; Formen, die es nicht gibt (soler im Futur), überspringen – begrenzt, damit nichts hängen bleibt
      let found = false, fallback = null;
      for (let i = 0; i < 200 && !found; i++) {
        const v = pick(verbs), tn = pick(tenses), pp = pick(allowedPersons(tn));
        if (!hasForm(v, tn, pp)) continue;
        if (!fallback) fallback = [v, tn, pp];
        if (`${v}|${tn}|${pp}` !== lastKey && (verbs.length === 1 || v !== current?.verb)) { [verb, tense, person] = [v, tn, pp]; found = true; }
      }
      if (!found && fallback) [verb, tense, person] = fallback;
      if (!found && !fallback) {
        // Auswahl ergibt keine einzige Form (z. B. nur „soler“ + nur Futur)
        current = null;
        $('#qTense').textContent = '';
        $('#qVerb').textContent = t('practice.noVerbs');
        $('#qDe').textContent = t('practice.noFormsHint');
        $('#qBody').innerHTML = '';
        $('#checkBtn').disabled = true;
        return;
      }
    }
    current = { verb, tense, persons: single ? [person] : allowedPersons(tense).filter((p) => hasForm(verb, tense, p)), answered: false, single };
    lastKey = `${verb}|${tense}|${person}`;
    renderQuestion();
  }

  function renderQuestion() {
    const { verb, tense, persons } = current;
    const c = conj(verb);
    const tt = TENSE[tense];
    $('#qTense').innerHTML = `${esc(tt.name)}<small>${esc(tt.en)}</small>`;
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
    const wasMistake = isMistake(known);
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
    trackMistake(key, correct, it.w, wasMistake);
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

  // „Meine Fehler“: Eintrag gilt als Fehler, wenn zuletzt falsch oder öfter falsch als richtig; nach 2× richtig in Folge gilt er als erledigt
  // (stats.mistakesCleared[key] = { s: Serie, w: Fehlerzahl bei Abschluss, t }), bis ein neuer Fehler dazukommt.
  const isMistake = (it) => !!it && (it.last === false || (it.w || 0) > (it.r || 0));
  const mistakeProgress = (key) => { const c = allStats().mistakesCleared; return (c && c[key] && c[key].s) || 0; };
  function mistakeCleared(key, w) {
    const c = allStats().mistakesCleared;
    const m = c && c[key];
    return !!m && m.s >= 2 && (w || 0) <= (m.w || 0);
  }
  function trackMistake(key, correct, w, wasMistake) {
    const mc = state.stats.mistakesCleared || (state.stats.mistakesCleared = {});
    const prev = allStats().mistakesCleared && allStats().mistakesCleared[key];
    if (!correct) { if (prev || mc[key]) mc[key] = { s: 0, w: prev ? prev.w : 0, t: Date.now() }; return; }
    if (!wasMistake && !(prev && prev.s)) return;
    const s = ((prev && prev.s) || 0) + 1;
    mc[key] = { s: Math.min(s, 2), w: s >= 2 ? w : (prev ? prev.w : 0), t: Date.now() };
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
  // Spanisch: Endung aus der Engine (Conj.endingOf) statt aus dem gemeinsamen Anfang aller Formen
  // (sonst fehlt bei comía/hablaría das í). Abweichungen getrennt nach unregelmäßig (rot) und Rechtschreibung (unterstrichen).
  function diffMask(a, b, keepDel = true) {
    const m = Array(a.length).fill(false);
    if (a === b) return m;
    let p = 0;
    while (p < a.length && p < b.length && a[p] === b[p]) p++;
    let q = 0;
    while (q < a.length - p && q < b.length - p && a[a.length - 1 - q] === b[b.length - 1 - q]) q++;
    if (p < a.length - q) for (let i = p; i < a.length - q; i++) m[i] = true;
    else if (keepDel && a.length) m[Math.min(p, a.length - 1)] = true; // nur etwas weggefallen (pon statt pone, haré statt haceré)
    return m;
  }
  // Unregelmäßig = Abweichung vom Rechtschreib-Grundmuster; Rechtschreibung = was danach noch vom reinen Grundmuster abweicht
  function stemMask(a, naive, ortho) {
    const x = diffMask(a, ortho);
    const idx = [], red = [];
    for (let i = 0; i < a.length; i++) if (!x[i]) { idx.push(i); red.push(a[i]); }
    const s = diffMask(red.join(''), naive, false);
    const cls = x.map((v) => (v ? 'x' : ''));
    s.forEach((v, k) => { if (v) cls[idx[k]] = 'o'; });
    return cls;
  }
  const ENCL = /(nos|os|te|se)$/;
  function markFormEs(form, naive, ortho, end, peel) {
    if (form == null) return '–';
    let tail = '';
    // Bejahter Imperativ reflexiver Verben: angehängtes Pronomen abtrennen (levánta|te)
    if (peel) {
      const m = form.match(ENCL);
      if (m) {
        tail = m[1];
        form = form.slice(0, -tail.length);
        naive = naive.replace(ENCL, '');
        ortho = ortho.replace(ENCL, '');
      }
    }
    let cls;
    if (end && form.endsWith(end)) {
      const cut = (w) => (w.endsWith(end) ? w.slice(0, -end.length) : w);
      const st = form.slice(0, -end.length);
      cls = stemMask(st, cut(naive), cut(ortho)).concat(Array(end.length).fill('e'));
    } else {
      cls = stemMask(form, naive, ortho);
      // Endung nur, soweit sie wirklich am Wortende steht (leyó: y = Rechtschreibung, ó = Endung)
      let k = 0;
      while (end && k < end.length && k < form.length && form[form.length - 1 - k] === end[end.length - 1 - k]) k++;
      for (let i = form.length - k; i < form.length; i++) if (!cls[i] && form[i] !== ' ') cls[i] = 'e';
    }
    let h = '', cur = null, buf = '';
    const CL = { x: 'cx', e: 'ce', o: 'co' };
    const flush = () => { if (buf) h += cur ? `<span class="${CL[cur]}">${esc(buf)}</span>` : esc(buf); buf = ''; };
    for (let i = 0; i < form.length; i++) { if (cls[i] !== cur) { flush(); cur = cls[i]; } buf += form[i]; }
    flush();
    return h + esc(tail);
  }
  function conjTableHtmlEs(verb, tense, person) {
    const c = conj(verb), reg = conjugate(verb, {}, { naive: true }), orth = Conj.orthoOf(verb, window.VERBS);
    const forms = c.tenses[tense], naive = reg.tenses[tense], ortho = orth.tenses[tense];
    const labels = isImp(tense) ? IMP_PERSONS : PERSONS;
    const compound = COMPOUND_TENSES.has(tense);
    let rows = '', spell = false;
    forms.forEach((f, i) => {
      if (f == null) return;
      let html;
      if (compound) {
        // Hilfsverb haber + Partizip: das Partizip mit -ado/-ido als Endung
        const words = f.split(' '), part = words.pop();
        const nP = naive[i].split(' ').pop(), oP = ortho[i].split(' ').pop();
        const pe = nP.slice(-3);
        html = `<span class="ce">${esc(words.join(' '))}</span> ${markFormEs(part, nP, oP, pe)}`;
      } else {
        html = markFormEs(f, naive[i] || f, ortho[i] || f, Conj.endingOf(verb, tense, i), c.reflexive && tense === 'imperativo');
      }
      if (html.includes('class="co"')) spell = true;
      rows += `<tr class="${i === person ? 'cur' : ''}"><td class="p">${esc(labels[i])}</td><td>${html}</td></tr>`;
    });
    return `<table class="ctable-t">${rows}</table>
      <div class="ctable-legend"><span class="ce">${esc(t('ctable.ending'))}</span> · <span class="cx">${esc(t('ctable.irregular'))}</span>${spell ? ` · <span class="co">${esc(t('ctable.spelling'))}</span>` : ''}</div>`;
  }
  const COMPOUND_TENSES = new Set(COMPOUND);
  function conjTableHtml(verb, tense, person) {
    if (Conj.endingOf) return conjTableHtmlEs(verb, tense, person);
    const c = conj(verb), reg = conjugate(verb, {}, { naive: true });
    const forms = c.tenses[tense], naive = reg.tenses[tense];
    const labels = isImp(tense) ? IMP_PERSONS : PERSONS;
    // Englisch: bei Partikelverben („sit down“) ist das Verbwort nicht das letzte Wort
    const kPart = window.COURSE.id === 'en' ? Math.max(0, verb.trim().split(/\s+/).length - 1) : 0;
    const lastWord = (f) => { const w = f.split(' '); return w.length > kPart ? w[w.length - 1 - kPart] : w[w.length - 1]; };
    let rows = '';
    if (COMPOUND_TENSES.has(tense)) {
      forms.forEach((f, i) => {
        if (f == null) return;
        const words = f.split(' '), tail = kPart && words.length > kPart ? words.splice(words.length - kPart) : [], part = words.pop(), nPart = lastWord(naive[i]);
        rows += `<tr class="${i === person ? 'cur' : ''}"><td class="p">${esc(labels[i])}</td><td><span class="ce">${esc(words.join(' '))}</span> ${markForm(part, nPart, 0)}${tail.length ? ' <span class="ce">' + esc(tail.join(' ')) + '</span>' : ''}</td></tr>`;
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
      if (current.single && pmode() !== 'free' && rec.changed) {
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
    if (pmode() !== 'free') renderSrsInfo(srsState(verbsForSet(S().verbSet)));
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
    const cv = vs === 'custom' ? (S().customVerbs || []) : [];
    const label = f || (grp ? grp.name : null) || (cv.length ? (cv.length > 4 ? cv.slice(0, 4).join(', ') + ' +' + (cv.length - 4) : cv.join(', ')) : null);
    $('#focusBanner').classList.toggle('hidden', !label);
    if (label) $('#focusVerbName').textContent = label;
  }
  $('#focusClear').addEventListener('click', () => {
    S().focusVerb = null;
    if ((S().verbSet || '').startsWith('group:') || S().verbSet === 'custom') S().verbSet = 'all';
    save(); renderFocusBanner(); nextQuestion();
  });


  // ——— Schnittstelle für das Vokabel-Modul ———
  function addActivity(n) {
    const st = state.stats;
    st.days = st.days || {};
    const k = dayKey();
    st.days[k] = Math.max(0, (st.days[k] || 0) + n);
    state.statsUpdated = Date.now();
    K.invalidateStats();
    renderScore();
  }
  function goalHtml() {
    const days = allStats().days || {};
    const goal = S().dailyGoal || 30;
    const today = days[dayKey()] || 0;
    return `<span class="goal ${today >= goal ? 'reached' : ''}">🎯 ${Math.min(today, goal)}/${goal}</span><span class="streak">🔥 ${dayStreak(days, goal)}</span>`;
  }

  // Hooks für die anderen Module (der Fragezustand bleibt privat in diesem Modul)
  const resetQuestion = () => { current = null; };
  const resetSession = () => { session = { r: 0, w: 0, streak: 0 }; };
  // Nach einem Abgleich: Anzeige im Tab „Üben“ auffrischen
  function refreshPractice() {
    if (current && !current.answered && pmode() !== 'free') renderSrsInfo(srsState(verbsForSet(S().verbSet)));
    if (!current) nextQuestion();
  }
  Object.assign(K, {
    nextQuestion, renderPracticeSeg, renderScore, renderFocusBanner, addActivity, goalHtml, verbsForSet,
    judge, record, allowedPersons, isMistake, mistakeCleared, mistakeProgress, trackMistake,
    resetQuestion, resetSession, refreshPractice, hasQuestion: () => !!current,
    dueCount: () => srsState(verbsForSet(S().verbSet)).due.length, // fällige Formen (Karte „Heute“)
  });
})();
