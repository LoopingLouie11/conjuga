/*
 * Tab „Lektionen“: Grammatik-Lektionen mit Übungen (Format: docs/lessons.md).
 * Daten: js/lessons/<kurs>.json, wird erst beim ersten Öffnen geladen.
 * Fortschritt: state.stats.lessons[id] = { best, done, t, rv, ri } (rv = nächste Auffrischung, ri = Abstand in Tagen) (über Geräte abgeglichen, siehe App.allStats).
 * Schnittstelle zu app.js: Lessons.render(), Lessons.back().
 */
(function () {
  'use strict';
  const A = window.App;
  const { esc } = A;
  const I = window.I18N;
  const t = (k, v) => I.t(k, v);
  const el = () => document.getElementById('learnLessons') || document.getElementById('view-lessons');
  const PASS = A.LESSON_PASS || 80; // Spanisch 100 %, sonst 80 % (js/core/state.js)
  const isDone = (x) => (A.lessonDone ? A.lessonDone(x) : !!(x && x.done));

  let data = null;       // Array der Lektionen
  let loading = null;    // Promise
  let failed = false;
  let screen = 'list';   // list | intro | ex | end
  let lesson = null, idx = 0, results = [], answered = false;
  let exs = [];          // Übungen der laufenden Runde (Lektion oder Auffrischung)
  let refreshing = false, refreshInfo = null;
  const DAY = 864e5, STEPS = [7, 21, 60, 150, 365], MAX_DUE = 3, REFRESH_N = 5;

  const norm = (s) => String(s || '').toLowerCase().replace(/[’`´]/g, "'").replace(/\s+/g, ' ').trim();
  const L = window.I18N.tx;
  const progress = () => (A.allStats().lessons || {});

  function load() {
    if (data) return Promise.resolve(data);
    if (loading) return loading;
    const url = 'js/lessons/' + window.COURSE.id + '.json';
    failed = false;
    loading = fetch(url)
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((j) => {
        data = Array.isArray(j.lessons) ? j.lessons : [];
        // offline vorhalten
        if ('serviceWorker' in navigator) navigator.serviceWorker.ready.then((r) => r.active && r.active.postMessage({ cache: ['./' + url] })).catch(() => {});
        return data;
      })
      .catch(() => { failed = true; })
      .finally(() => { loading = null; });
    return loading;
  }

  function setHead() {
    if (screen === 'list') { A.setTitle(t('view.lessons')); A.setBack(false); }
    else { A.setTitle((lesson.icon ? lesson.icon + ' ' : '') + L(lesson.title)); A.setBack(true); }
  }

  function render() {
    if (!data) {
      el().innerHTML = `<div class="les-msg">${esc(t(failed ? 'les.error' : 'les.loading'))}${failed ? `<br><button class="btn small" id="lesRetryLoad">${esc(t('les.retryLoad'))}</button>` : ''}</div>`;
      const rb = el().querySelector('#lesRetryLoad');
      if (rb) rb.addEventListener('click', () => { failed = false; render(); });
      if (!failed) load().then(() => { if (A.currentTab() === 'lessons') render(); });
      return;
    }
    if (screen !== 'list' && !lesson) screen = 'list';
    if (screen === 'list') renderList();
    else if (screen === 'intro') renderIntro();
    else if (screen === 'ex') renderEx();
    else renderEnd();
    setHead();
    window.scrollTo(0, 0);
  }

  const isDue = (x) => !!(isDone(x) && x.rv && x.rv <= Date.now());

  function status(l, p) {
    const x = p[l.id];
    if (isDone(x)) return (isDue(x) ? `<span class="les-due">${esc(t('les.due'))}</span>` : '') + `<span class="les-st done">✓</span>`;
    if (x && x.best) return `<span class="les-st">${x.best}%</span>`;
    return `<span class="les-st new">${esc(t('les.new'))}</span>`;
  }

  function renderList() {
    if (!data.length) { el().innerHTML = `<div class="les-msg">${esc(t('les.empty'))}</div>`; return; }
    const p = progress();
    const done = data.filter((l) => isDone(p[l.id])).length;
    let h = `<div class="card les-overall"><div class="les-ov-text">${esc(t('les.progress', { done, total: data.length }))}</div>
      <div class="bar"><i style="width:${Math.round((done / data.length) * 100)}%"></i></div></div>`;
    const levels = [];
    data.forEach((l) => { const lv = l.level || ''; if (!levels.includes(lv)) levels.push(lv); });
    levels.sort();
    const due = data.filter((l) => isDue(p[l.id])).sort((a, b) => p[a.id].rv - p[b.id].rv).slice(0, MAX_DUE);
    if (due.length) {
      h += `<div class="section-title">${esc(t('les.refresh'))}</div><ul class="les-list les-refresh">`;
      for (const l of due) {
        h += `<li><button type="button" class="les-row" data-refresh="${esc(l.id)}">
          <span class="les-ic">${esc(l.icon || '📘')}</span>
          <span class="les-tt"><b>${esc(L(l.title))}</b><small>${esc(t('les.exercises', { n: Math.min(REFRESH_N, (l.exercises || []).length) }))}</small></span>
          <span class="les-due">${esc(t('les.due'))}</span></button></li>`;
      }
      h += '</ul>';
    }
    for (const lv of levels) {
      const items = data.filter((l) => (l.level || '') === lv);
      if (lv) h += `<div class="section-title">${esc(lv)}</div>`;
      h += '<ul class="les-list">';
      for (const l of items) {
        h += `<li><button type="button" class="les-row" data-id="${esc(l.id)}">
          <span class="les-ic">${esc(l.icon || '📘')}</span>
          <span class="les-tt"><b>${esc(L(l.title))}</b><small>${esc(t('les.exercises', { n: (l.exercises || []).length }))}</small></span>
          ${status(l, p)}</button></li>`;
      }
      h += '</ul>';
    }
    el().innerHTML = h;
    el().querySelectorAll('.les-row[data-id]').forEach((b) => b.addEventListener('click', () => open(b.dataset.id)));
    el().querySelectorAll('.les-row[data-refresh]').forEach((b) => b.addEventListener('click', () => startRefresh(b.dataset.refresh)));
  }

  function startRefresh(id) {
    lesson = data.find((l) => l.id === id);
    if (!lesson) return;
    const all = (lesson.exercises || []).slice();
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    exs = all.slice(0, REFRESH_N);
    refreshing = true; refreshInfo = null;
    idx = 0; results = []; answered = false; screen = 'ex';
    render();
  }

  function open(id) {
    lesson = data.find((l) => l.id === id);
    if (!lesson) return;
    refreshing = false;
    screen = 'intro';
    render();
  }

  function renderIntro() {
    el().innerHTML = `<div class="card les-intro"><div class="les-intro-ic">${esc(lesson.icon || '')}</div>
      <div class="les-body">${L(lesson.intro)}</div></div>
      <button class="btn primary block" id="lesStart">${esc(t('les.start'))}</button>`;
    el().querySelector('#lesStart').addEventListener('click', start);
  }

  function start() {
    exs = lesson.exercises; refreshing = false;
    idx = 0; results = []; answered = false; screen = 'ex';
    render();
  }

  function dotsHtml() {
    const n = exs.length;
    let h = '<div class="les-dots" aria-label="' + esc(t('les.step', { i: idx + 1, n })) + '">';
    for (let i = 0; i < n; i++) {
      const c = i < results.length ? (results[i] ? 'ok' : 'bad') : i === idx ? 'cur' : '';
      h += `<i class="${c}"></i>`;
    }
    return h + '</div>';
  }

  function judgeGap(input, answers) {
    const a = norm(input);
    if (!a) return null;
    const list = answers.map(norm);
    if (list.includes(a)) return 'ok';
    const sa = A.stripAccents(a);
    if (list.some((x) => A.stripAccents(x) === sa)) return 'accent';
    return 'bad';
  }

  function renderEx() {
    const ex = exs[idx];
    const q = String(ex.q || '');
    const parts = q.split('___');
    const sentence = parts.length > 1
      ? esc(parts[0]) + '<span class="ex-gap" id="lesGap" style="min-width:4ch">&nbsp;</span>' + esc(parts.slice(1).join('___'))
      : esc(q);
    let body;
    if (ex.type === 'choice') {
      body = `<div class="les-opts">${ex.options.map((o, i) => `<button type="button" class="les-opt" data-i="${i}">${esc(o)}</button>`).join('')}</div>`;
    } else {
      body = `<input class="answer ex-input" id="lesInput" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${esc(t('les.placeholder'))}">
        <div class="accentbar ex-accents">${Conj.ACCENT_KEYS.map((k) => `<button type="button">${esc(k)}</button>`).join('')}</div>`;
    }
    el().innerHTML = `${dotsHtml()}<div class="card les-ex">
      <div class="ex-sentence" id="lesSent">${sentence}</div>
      ${body}
      <div class="feedback ex-feedback" id="lesFb" aria-live="polite"></div>
      <div class="les-after hidden" id="lesAfter"></div>
      <div class="quiz-actions">${ex.type === 'gap' ? `<button class="btn primary" id="lesCheck">${esc(t('les.check'))}</button>` : ''}<button class="btn primary hidden" id="lesNext"></button></div></div>`;
    answered = false;
    const next = el().querySelector('#lesNext');
    next.addEventListener('click', advance);

    if (ex.type === 'choice') {
      el().querySelectorAll('.les-opt').forEach((b) => b.addEventListener('click', () => {
        if (answered) return;
        const i = +b.dataset.i;
        const ok = i === ex.answer;
        el().querySelectorAll('.les-opt').forEach((o) => { o.disabled = true; });
        el().querySelector(`.les-opt[data-i="${ex.answer}"]`).classList.add('ok');
        if (!ok) b.classList.add('bad');
        const sol = ex.options[ex.answer];
        // why[i]: Erklärung, warum genau diese falsche Option nicht passt
        reveal(ex, ok ? 'ok' : 'bad', sol, ok ? '' : L((ex.why || [])[i]));
      }));
    } else {
      const inp = el().querySelector('#lesInput');
      el().querySelector('.ex-accents').addEventListener('pointerdown', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        e.preventDefault();
        if (inp.readOnly) return;
        const s = inp.selectionStart ?? inp.value.length, en = inp.selectionEnd ?? inp.value.length;
        inp.value = inp.value.slice(0, s) + b.textContent + inp.value.slice(en);
        inp.focus();
        inp.setSelectionRange(s + 1, s + 1);
      });
      const check = () => {
        if (answered) { advance(); return; }
        const answers = Array.isArray(ex.answer) ? ex.answer : [ex.answer];
        const res = judgeGap(inp.value, answers);
        if (!res) return;
        inp.readOnly = true;
        inp.classList.add(res === 'bad' ? 'bad' : 'ok');
        // mistakes: [{ a: [typische falsche Antworten], why: {…} }] → gezielte Erklärung
        let why = '';
        if (res === 'bad' && Array.isArray(ex.mistakes)) {
          const a = norm(inp.value), sa = A.stripAccents(a);
          const m = ex.mistakes.find((x) => (x.a || []).some((w) => norm(w) === a || A.stripAccents(norm(w)) === sa));
          if (m) why = L(m.why);
        }
        reveal(ex, res, answers[0], why);
      };
      el().querySelector('#lesCheck').addEventListener('click', check);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
      inp.focus();
    }
  }

  function reveal(ex, res, sol, why) {
    answered = true;
    const ok = res !== 'bad';
    results.push(ok);
    A.addActivity(1);
    A.save();
    const gap = el().querySelector('#lesGap');
    if (gap) gap.outerHTML = `<mark class="ex-sol ${ok ? 'ok' : 'bad'}">${esc(sol)}</mark>`;
    const msg = res === 'ok' ? t('les.ok') : res === 'accent' ? t('les.accent') : t('les.wrong');
    el().querySelector('#lesFb').innerHTML = `<span class="${ok ? 'ok' : 'bad'}">${esc(msg)}</span>` + (res === 'ok' ? '' : ` ${esc(t('les.solution'))} <span class="sol">${esc(sol)}</span>`);
    if (window.Lookup) window.Lookup.attach(el().querySelector('#lesSent'), {});
    const tr = L(ex.tr), ex2 = L(ex.explain);
    const after = el().querySelector('#lesAfter');
    // Bei Fehlern: gezielte Erklärung zur gewählten Antwort + Regel der Lektion zum Nachlesen
    const rule = !ok && lesson && L(lesson.intro) ? `<details class="les-rule"><summary>📖 ${esc(t('les.rule'))}</summary><div class="les-rule-body">${L(lesson.intro)}</div></details>` : '';
    if (tr || ex2 || why || rule) {
      after.classList.remove('hidden');
      after.innerHTML = (why ? `<div class="les-why">✗ ${esc(why)}</div>` : '') + (tr ? `<div class="les-tr">${esc(tr)}</div>` : '')
        + (ex2 ? `<div class="les-explain">${ok ? '' : '💡 '}${esc(ex2)}</div>` : '') + rule;
    }
    const acc = el().querySelector('.ex-accents');
    if (acc) acc.classList.add('hidden');
    const chk = el().querySelector('#lesCheck');
    if (chk) chk.classList.add('hidden');
    const dots = el().querySelectorAll('.les-dots i');
    if (dots[idx]) dots[idx].className = ok ? 'ok' : 'bad';
    const n = el().querySelector('#lesNext');
    n.textContent = t(idx + 1 >= exs.length ? 'les.finish' : 'les.next');
    n.classList.remove('hidden');
    n.focus({ preventScroll: true });
  }

  function advance() {
    if (!answered) return;
    if (idx + 1 >= exs.length) { finishLesson(); return; }
    idx++;
    renderEx();
  }

  let lastPct = 0, prevBest = 0;
  function finishLesson() {
    const n = exs.length;
    const okN = results.filter(Boolean).length;
    lastPct = Math.round((okN / n) * 100);
    const st = A.state.stats;
    st.lessons = st.lessons || {};
    const old = progress()[lesson.id] || {};
    const now = Date.now();
    prevBest = old.best || 0;
    if (refreshing) {
      // Auffrischung: Bestwert bleibt, nur der Wiederholungsplan ändert sich
      let ri, rv, ok = lastPct >= PASS;
      if (ok) { ri = STEPS.find((d) => d > (old.ri || 0)) || STEPS[STEPS.length - 1]; rv = now + ri * DAY; }
      else { ri = STEPS[0]; rv = now + 2 * DAY; }
      st.lessons[lesson.id] = { best: Math.max(old.best || 0, lastPct), done: true, t: now, rv, ri };
      refreshInfo = { ok, days: ok ? ri : 2 };
    } else {
      const best = Math.max(prevBest, lastPct);
      const done = best >= PASS || (PASS < 100 && !!old.done);
      const e = { best, done, t: now };
      if (old.rv && isDone(old)) { e.rv = old.rv; e.ri = old.ri; }
      else if (done) { e.rv = now + STEPS[0] * DAY; e.ri = STEPS[0]; } // erstmals abgeschlossen
      st.lessons[lesson.id] = e;
    }
    A.state.statsUpdated = Date.now();
    A.save();
    screen = 'end';
    render();
  }

  function renderEnd() {
    if (refreshing) { renderRefreshEnd(); return; }
    const n = exs.length, okN = results.filter(Boolean).length;
    const passed = lastPct >= PASS;
    const best = (progress()[lesson.id] || {}).best || lastPct;
    const i = data.indexOf(lesson);
    const nextL = data[i + 1];
    el().innerHTML = `<div class="card les-end">
      <div class="les-end-ic">${passed ? '🎉' : '💪'}</div>
      <div class="les-end-pct ${passed ? 'ok' : 'bad'}">${lastPct}%</div>
      <div class="les-end-sc">${esc(t('les.score', { ok: okN, total: n }))}</div>
      <div class="les-end-msg">${esc(passed ? t('les.passed') : t(PASS >= 100 ? 'les.failedAll' : 'les.failed'))}</div>
      <div class="les-end-best">${esc(t('les.best', { pct: best }))}</div></div>
      ${nextL ? `<button class="btn primary block" id="lesNextL">${esc(t('les.nextLesson'))}</button>` : ''}
      <button class="btn block" id="lesRetry">${esc(t('les.retry'))}</button>
      <button class="btn ghost block" id="lesList">${esc(t('les.list'))}</button>`;
    el().querySelector('#lesRetry').addEventListener('click', start);
    el().querySelector('#lesList').addEventListener('click', toList);
    if (nextL) el().querySelector('#lesNextL').addEventListener('click', () => open(nextL.id));
  }

  function renderRefreshEnd() {
    const n = exs.length, okN = results.filter(Boolean).length;
    const ok = refreshInfo ? refreshInfo.ok : lastPct >= PASS;
    el().innerHTML = `<div class="card les-end">
      <div class="les-end-ic">${ok ? '🎉' : '💪'}</div>
      <div class="les-end-pct ${ok ? 'ok' : 'bad'}">${lastPct}%</div>
      <div class="les-end-sc">${esc(t('les.score', { ok: okN, total: n }))}</div>
      <div class="les-end-msg">${esc(t(ok ? 'les.refreshOk' : 'les.refreshBad', { d: refreshInfo ? refreshInfo.days : 2 }))}</div></div>
      <button class="btn primary block" id="lesList">${esc(t('les.list'))}</button>`;
    el().querySelector('#lesList').addEventListener('click', toList);
  }

  function toList() { screen = 'list'; lesson = null; refreshing = false; render(); }

  // Zurück-Taste der Kopfzeile: true = behandelt
  function back() {
    if (screen === 'list') return false;
    toList();
    return true;
  }

  window.Lessons = { render, back };
})();
