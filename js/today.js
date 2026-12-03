/*
 * Tab „Üben“, oben: (1) Wochenrückblick (Montag bzw. erster Start in der neuen Woche, schließbar, pro Woche gemerkt)
 * und (2) Karte „Heute“ mit den Aufgaben des Tages (fällige Formen, Vokabeln, Lektionen-Auffrischung, Tagesziel).
 */
(function () {
  'use strict';
  const A = window.App, Sync = window.Sync, I18N = window.I18N;
  const { esc, $ } = A;
  const STR = {
    de: {
      today: 'Heute', done: 'erledigt', allDone: 'Alles geschafft 🎉', goal: 'Tagesziel', forms: 'Fällige Formen', vocab: 'Fällige Vokabeln', lessons: 'Lektionen auffrischen',
      go: 'Los', weekly: 'Letzte Woche', answers: 'Antworten', days: 'aktive Tage', words: 'neue Wörter', lessonsDone: 'Lektionen', rank: 'Platz {n} von {total}',
      dismiss: 'Schließen', of: 'von',
    },
    en: {
      today: 'Today', done: 'done', allDone: 'All done 🎉', goal: 'Daily goal', forms: 'Verb forms due', vocab: 'Vocab due', lessons: 'Lesson refreshers',
      go: 'Go', weekly: 'Last week', answers: 'answers', days: 'active days', words: 'new words', lessonsDone: 'lessons', rank: 'Rank {n} of {total}',
      dismiss: 'Dismiss', of: 'of',
    },
  };
  const tt = (k, v) => {
    let s = (STR[I18N.lang] || STR.en)[k] || STR.en[k] || k;
    if (v) s = s.replace(/\{(\w+)\}/g, (m, x) => (x in v ? String(v[x]) : m));
    return s;
  };
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } return null; };
  const DAY = 864e5;

  function wrap() {
    let w = $('#motiv');
    if (!w) {
      w = document.createElement('div');
      w.id = 'motiv';
      w.innerHTML = '<div id="motivDuel"></div><div id="motivWeekly"></div><div id="motivToday"></div>';
      $('#view-practice').prepend(w);
    }
    return w;
  }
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
    const open = LS('conjuga:todayOpen') === '1'; // standardmäßig zugeklappt (Platz auf dem Handy)
    el.innerHTML = `<div class="today-card ${all ? 'all' : ''}"><button class="today-head" id="todayHead" aria-expanded="${open}">
        <b>📅 ${esc(tt('today'))}</b><span class="today-sum">${all ? esc(tt('allDone')) : `${nDone}/${list.length} ${esc(tt('done'))}`}</span><span class="chev">${open ? '⌃' : '⌄'}</span></button>
      ${open ? `<ul class="today-list">${list.map((x) => `<li class="${x.done ? 'done' : ''}"><span class="t-mark">${x.done ? '✓' : ''}</span><span class="t-ic">${x.icon}</span>
        <span class="t-lbl">${esc(x.label)}</span><span class="t-n">${esc(x.text)}</span>${x.go ? `<button class="btn small" data-go="${x.id}">${esc(tt('go'))}</button>` : '<span class="t-go"></span>'}</li>`).join('')}</ul>` : ''}</div>`;
    $('#todayHead').addEventListener('click', () => { LS('conjuga:todayOpen', open ? '0' : '1'); draw(); });
    el.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.go;
      if (id === 'forms') {
        A.S().practiceMode = 'srs'; A.save(); A.renderPracticeSeg(); A.nextQuestion();
        window.scrollTo(0, 0);
        const q = $('#quiz'); if (q) q.scrollIntoView({ block: 'start', behavior: 'smooth' });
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
  async function renderWeekly() {
    wrap();
    const el = $('#motivWeekly');
    if (!el) return;
    const cur = weekStart(Date.now()), key = A.dayKey(cur.getTime());
    if (LS('conjuga:weeklyDone') === key) { el.innerHTML = ''; return; }
    const last = new Date(cur); last.setDate(last.getDate() - 7);
    const keys = [];
    for (let i = 0; i < 7; i++) { const d = new Date(last); d.setDate(d.getDate() + i); keys.push(A.dayKey(d.getTime())); }
    const st = A.allStats(), days = st.days || {};
    const answers = keys.reduce((a, k) => a + (days[k] || 0), 0);
    if (!answers) { el.innerHTML = ''; return; }
    const active = keys.filter((k) => days[k] > 0).length;
    const t0 = last.getTime(), t1 = cur.getTime();
    const items = window.Vocab && Vocab.stats ? Vocab.stats().items : {};
    const words = Object.values(items).filter((it) => it && !it.sk && it.f >= t0 && it.f < t1).length;
    const lessons = Object.values(st.lessons || {}).filter((l) => l && l.done && l.t >= t0 && l.t < t1).length;
    let rank = '';
    if (Sync.load() && window.Social && Social.loadFriends) {
      try {
        const fr = (await Social.loadFriends()) || [];
        if (fr.length > 1) {
          const tot = (f) => Object.values(f.courses || {}).reduce((a, s) => a + keys.reduce((b, k) => b + ((s.days || {})[k] || 0), 0), 0);
          const me = fr.find((f) => f.me);
          const mine = me ? Math.max(tot(me), answers) : answers;
          const pos = 1 + fr.filter((f) => !f.me && tot(f) > mine).length;
          rank = `<span class="wk-rank">🏅 ${esc(tt('rank', { n: pos, total: fr.length }))}</span>`;
        }
      } catch (e) { /* offline: ohne Platz */ }
    }
    el.innerHTML = `<div class="weekly-card"><div class="wk-head"><b>📊 ${esc(tt('weekly'))}</b>${rank}
        <button class="icon-btn small" id="weeklyX" aria-label="${esc(tt('dismiss'))}">✕</button></div>
      <div class="wk-grid"><div><b>${answers}</b><small>${esc(tt('answers'))}</small></div><div><b>${active}/7</b><small>${esc(tt('days'))}</small></div>
      <div><b>${words}</b><small>${esc(tt('words'))}</small></div><div><b>${lessons}</b><small>${esc(tt('lessonsDone'))}</small></div></div></div>`;
    $('#weeklyX').addEventListener('click', () => { LS('conjuga:weeklyDone', key); el.innerHTML = ''; });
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
  window.Today = { render: renderToday, renderWeekly };
})();
