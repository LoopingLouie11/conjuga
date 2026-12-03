/*
 * Tab „Üben“, oben: eine schmale Leiste (Heute · Duell · Rückblick · Freunde, siehe App.motivWrap) mit (1) Wochenrückblick (Montag bzw. erster Start in der neuen Woche, schließbar, pro Woche gemerkt)
 * und (2) Karte „Heute“ mit den Aufgaben des Tages (fällige Formen, Vokabeln, Lektionen-Auffrischung, Tagesziel).
 */
(function () {
  'use strict';
  const A = window.App, Sync = window.Sync, I18N = window.I18N;
  const { esc, $ } = A;
  const STR = I18N.dict({
    en: {
      today: 'Today', done: 'done', allDone: 'All done 🎉', goal: 'Daily goal', forms: 'Verb forms due', vocab: 'Vocab due', lessons: 'Lesson refreshers',
      go: 'Go', weekly: 'Last week', answers: 'answers', days: 'active days', words: 'new words', lessonsDone: 'lessons', rank: 'Rank {n} of {total}',
      dismiss: 'Dismiss', of: 'of', weeklyEmpty: 'Practice this week – your recap shows up here next Monday.',
    },
    es: {
      today: 'Hoy', done: 'hecho', allDone: 'Todo hecho 🎉', goal: 'Objetivo diario', forms: 'Formas verbales pendientes', vocab: 'Vocabulario pendiente', lessons: 'Repasos de lecciones',
      go: 'Ir', weekly: 'Semana pasada', answers: 'respuestas', days: 'días activos', words: 'palabras nuevas', lessonsDone: 'lecciones', rank: 'Puesto {n} de {total}',
      dismiss: 'Descartar', of: 'de', weeklyEmpty: 'Practica esta semana – tu resumen aparecerá aquí el próximo lunes.',
    },
  });
  const tt = (k, v) => {
    let s = STR[k] || k;
    if (v) s = s.replace(/\{(\w+)\}/g, (m, x) => (x in v ? String(v[x]) : m));
    return s;
  };
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } return null; };
  const DAY = 864e5;

  const wrap = () => A.motivWrap();
  const goTab = (tab) => document.querySelector(`.tabbar [data-tab="${tab}"]`).click();

  // ——— Heute ———
  function tasks() {
    const days = A.allStats().days || {}, goal = A.S().dailyGoal || 30, n = days[A.dayKey()] || 0;
    const list = [{ id: 'goal', icon: '🎯', label: tt('goal'), text: `${Math.min(n, goal)}/${goal}`, done: n >= goal }];
    const due = A.dueCount ? A.dueCount() : 0;
    list.push({ id: 'forms', icon: '🔁', label: tt('forms'), text: String(due), done: due === 0, go: due > 0 });
    if (window.Vocab && Vocab.stats) { const v = Vocab.stats().due; list.push({ id: 'vocab', icon: '📚', label: tt('vocab'), text: String(v), done: v === 0, go: v > 0 }); }
    const ls = A.allStats().lessons || {}, now = Date.now();
    const l = Object.values(ls).filter((x) => x && x.done && x.rv && x.rv <= now).length;
    if (Object.keys(ls).length || window.Lessons) list.push({ id: 'lessons', icon: '🎓', label: tt('lessons'), text: String(l), done: l === 0, go: l > 0 });
    return list;
  }
  let todayTimer = null;
  function renderToday() {
    clearTimeout(todayTimer);
    todayTimer = setTimeout(draw, 250);
  }
  function draw() {
    wrap();
    const el = $('#motivToday');
    if (!el) return;
    const list = tasks(), nDone = list.filter((x) => x.done).length, all = nDone === list.length;
    const g = list.find((x) => x.id === 'goal');
    $('#chipToday').classList.toggle('all', all);
    $('#chipTodayTxt').innerHTML = all ? `<b>${esc(tt('allDone'))}</b>` : `<b>${esc(tt('today'))}</b><span class="s-sub">${nDone}/${list.length} ${esc(tt('done'))}${g ? ` · 🎯 ${esc(g.text)}` : ''}</span>`;
    el.innerHTML = `<div class="today-card ${all ? 'all' : ''}"><ul class="today-list">${list.map((x) => `<li class="${x.done ? 'done' : ''}"><span class="t-mark">${x.done ? '✓' : ''}</span><span class="t-ic">${x.icon}</span>
        <span class="t-lbl">${esc(x.label)}</span><span class="t-n">${esc(x.text)}</span>${x.go ? `<button class="btn small" data-go="${x.id}">${esc(tt('go'))}</button>` : '<span class="t-go"></span>'}</li>`).join('')}</ul></div>`;
    el.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.go;
      A.motivClose();
      if (id === 'forms') {
        A.S().practiceMode = 'srs'; A.save(); A.renderPracticeSeg(); A.nextQuestion();
        window.scrollTo(0, 0);
      } else if (id === 'vocab') { if (Vocab.showLearn) Vocab.showLearn(); goTab('vocab'); }
      else if (id === 'lessons') goTab('lessons');
    }));
  }

  // ——— Wochenrückblick ———
  function weekStart(ts) {
    const d = new Date(ts);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // Montag
    return d;
  }
  // Zahlen der letzten Woche (Mo–So) + Platz unter Freunden
  async function weeklyData() {
    const cur = weekStart(Date.now()), key = A.dayKey(cur.getTime());
    const last = new Date(cur); last.setDate(last.getDate() - 7);
    const keys = [];
    for (let i = 0; i < 7; i++) { const d = new Date(last); d.setDate(d.getDate() + i); keys.push(A.dayKey(d.getTime())); }
    const st = A.allStats(), days = st.days || {};
    const answers = keys.reduce((a, k) => a + (days[k] || 0), 0);
    const active = keys.filter((k) => days[k] > 0).length;
    const t0 = last.getTime(), t1 = cur.getTime();
    const items = window.Vocab && Vocab.stats ? Vocab.stats().items : {};
    const words = Object.values(items).filter((it) => it && !it.sk && it.f >= t0 && it.f < t1).length;
    const lessons = Object.values(st.lessons || {}).filter((l) => l && l.done && l.t >= t0 && l.t < t1).length;
    let rank = '';
    if (answers && Sync.load() && window.Social && Social.loadFriends) {
      try {
        const fr = (await Social.loadFriends()) || [];
        if (fr.length > 1) {
          const tot = (f) => Object.values(f.courses || {}).reduce((a, s) => a + keys.reduce((b, k) => b + ((s.days || {})[k] || 0), 0), 0);
          const me = fr.find((f) => f.me);
          const mine = me ? Math.max(tot(me), answers) : answers;
          const pos = 1 + fr.filter((f) => !f.me && tot(f) > mine).length;
          rank = tt('rank', { n: pos, total: fr.length });
        }
      } catch (e) { /* offline: ohne Platz */ }
    }
    return { key, answers, active, words, lessons, rank };
  }
  const gridHtml = (d) => `<div class="wk-grid"><div><b>${d.answers}</b><small>${esc(tt('answers'))}</small></div><div><b>${d.active}/7</b><small>${esc(tt('days'))}</small></div>
      <div><b>${d.words}</b><small>${esc(tt('words'))}</small></div><div><b>${d.lessons}</b><small>${esc(tt('lessonsDone'))}</small></div></div>`;
  async function renderWeekly() {
    wrap();
    const el = $('#motivWeekly');
    if (!el) return;
    const cur = weekStart(Date.now()), key = A.dayKey(cur.getTime());
    if (LS('conjuga:weeklyDone') === key) { el.innerHTML = ''; return; }
    const d = await weeklyData();
    if (!d.answers) { el.innerHTML = ''; return; }
    el.innerHTML = `<div class="weekly-card"><div class="wk-head"><b>📊 ${esc(tt('weekly'))}</b>${d.rank ? `<span class="wk-rank">🏅 ${esc(d.rank)}</span>` : '<span class="wk-rank"></span>'}
        <button class="icon-btn small" id="weeklyX" aria-label="${esc(tt('dismiss'))}">✕</button></div>${gridHtml(d)}</div>`;
    $('#weeklyX').addEventListener('click', () => { LS('conjuga:weeklyDone', key); el.innerHTML = ''; A.motivClose(); });
  }
  // Wochenrückblick als feste Karte im Profil › Friends
  async function fillWeekly(el) {
    if (!el) return;
    const d = await weeklyData();
    if (!d.answers) { el.innerHTML = `<div class="empty-inline"><div class="empty-ic">📊</div><p>${esc(tt('weeklyEmpty'))}</p></div>`; return; }
    el.innerHTML = `<div class="wk-head"><b>📊 ${esc(tt('weekly'))}</b>${d.rank ? `<span class="wk-rank">🏅 ${esc(d.rank)}</span>` : ''}</div>${gridHtml(d)}`;
  }

  function init() {
    wrap();
    draw();
    renderWeekly();
    const g = $('#scoreGoal');
    if (g) new MutationObserver(renderToday).observe(g, { childList: true, characterData: true, subtree: true });
    document.querySelector('.tabbar [data-tab="practice"]').addEventListener('click', renderToday);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { renderToday(); renderWeekly(); } });
  }
  setTimeout(init, 400);
  // nach dem Abgleich mit dem Server ändern sich Stände → neu zeichnen (Vokabeln werden spät geladen)
  setTimeout(renderToday, 2500);
  window.Today = { render: renderToday, renderWeekly, fillWeekly };
})();
