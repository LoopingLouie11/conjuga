/*
 * Abzeichen: werden aus dem lokalen Lernstand des aktuellen Kurses (Serie, Antworten, Vokabeln, Lektionen,
 * Lesen/Dialoge/Sprechen) und den Duell-Ergebnissen berechnet. Einmal verdiente bleiben erhalten
 * (localStorage conjuga:badges:<kurs>). Die IDs gehen mit in die Kurz-Statistik (doc.summary.badges),
 * damit Freunde in der Rangliste Anzahl und die wichtigsten Abzeichen sehen.
 * Schnittstelle: Badges.earnedIds(), Badges.html(), Badges.topEmojis(ids, n), Badges.onDuels().
 */
(function () {
  'use strict';
  const A = window.App, COURSE = window.COURSE, I18N = window.I18N;
  const { esc } = A;
  const STR = I18N.dict({
    en: {
      title: 'Badges', earned: '{n} of {total} earned',
      streak3: '3-day streak', streak7: 'A week in a row', streak30: '30-day streak',
      answers100: '100 answers', answers1000: '1000 answers', answers5000: '5000 answers',
      vocab50: '50 words', vocab250: '250 words', vocab1000: '1000 words',
      lessonFirst: 'First lesson', lessons10: '10 lessons', lessonsA1: 'All A1 lessons',
      duelWin1: 'First win', duelWin5: '5 duel wins',
      reading3: 'Bookworm', dialogues3: 'Dialogue pro', speaking20: 'Speaker',
    },
    es: {
      title: 'Insignias', earned: '{n} de {total} conseguidas',
      streak3: 'Racha de 3 días', streak7: 'Una semana seguida', streak30: 'Racha de 30 días',
      answers100: '100 respuestas', answers1000: '1000 respuestas', answers5000: '5000 respuestas',
      vocab50: '50 palabras', vocab250: '250 palabras', vocab1000: '1000 palabras',
      lessonFirst: 'Primera lección', lessons10: '10 lecciones', lessonsA1: 'Todas las lecciones A1',
      duelWin1: 'Primera victoria', duelWin5: '5 duelos ganados',
      reading3: 'Ratón de biblioteca', dialogues3: 'Experto en diálogos', speaking20: 'Conversador',
    },
  });
  const nm = (id) => STR[id] || id;
  const tt = (k, v) => nm(k).replace(/\{(\w+)\}/g, (m, x) => (v && x in v ? v[x] : m));

  // id, Emoji, Gewicht (für „wichtigste“), Messwert, Ziel
  const DEFS = [
    ['streak3', '🔥', 1, 'streak', 3], ['streak7', '🔥', 3, 'streak', 7], ['streak30', '🌋', 8, 'streak', 30],
    ['answers100', '💯', 1, 'answers', 100], ['answers1000', '🎯', 4, 'answers', 1000], ['answers5000', '🏆', 9, 'answers', 5000],
    ['vocab50', '📗', 1, 'vocab', 50], ['vocab250', '📚', 4, 'vocab', 250], ['vocab1000', '🧠', 9, 'vocab', 1000],
    ['lessonFirst', '🎓', 1, 'lessons', 1], ['lessons10', '📖', 4, 'lessons', 10], ['lessonsA1', '🥇', 6, 'a1', 1],
    ['duelWin1', '⚔️', 2, 'duels', 1], ['duelWin5', '🛡️', 5, 'duels', 5],
    ['reading3', '📰', 3, 'reading', 3], ['dialogues3', '💬', 3, 'dialogues', 3], ['speaking20', '🎤', 3, 'speaking', 20],
  ];
  const W = Object.fromEntries(DEFS.map((d) => [d[0], d]));
  const KEY = 'conjuga:badges:' + COURSE.id;

  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const write = (ids) => { try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch (e) { /* kein Speicher */ } };

  // Lektionen (für „alle A1“): Datei einmal laden, ohne die Lernen-Ansicht zu stören
  let a1Ids = null, a1Loading = false;
  function loadA1() {
    if (a1Ids || a1Loading) return;
    a1Loading = true;
    fetch('js/lessons/' + COURSE.id + '.json').then((r) => (r.ok ? r.json() : null)).then((j) => {
      a1Ids = ((j && j.lessons) || []).filter((l) => l.level === 'A1').map((l) => l.id);
      if (a1Ids.length) { write(unionEarned()); rerender(); }
    }).catch(() => {});
  }

  function longestStreak(days, goal) {
    const keys = Object.keys(days).filter((k) => days[k] >= goal).sort();
    let best = 0, run = 0, prev = null;
    for (const k of keys) {
      const [y, m, d] = k.split('-').map(Number);
      const ts = Date.UTC(y, m - 1, d);
      run = prev !== null && ts - prev === 864e5 ? run + 1 : 1;
      prev = ts;
      if (run > best) best = run;
    }
    return best;
  }
  const count = (x) => (typeof x === 'number' ? x : x && typeof x === 'object' ? Object.values(x).filter((v) => v && (v.done || v.score || v.best)).length : 0);

  function measures() {
    const st = A.allStats(), goal = A.S().dailyGoal || 30, days = st.days || {};
    const lessons = st.lessons || {}, doneIds = Object.keys(lessons).filter((id) => (A.lessonDone ? A.lessonDone(lessons[id]) : lessons[id].done));
    const m = {
      streak: Math.max(A.dayStreak(days, goal), longestStreak(days, goal)),
      answers: (st.total.r || 0) + (st.total.w || 0),
      vocab: window.Vocab && Vocab.stats ? Vocab.stats().known : 0,
      lessons: doneIds.length,
      duels: window.Duels ? Duels.wins() : 0,
      reading: count(st.reading), dialogues: count(st.dialogues), speaking: (st.speaking && st.speaking.good) || 0,
    };
    m.a1 = a1Ids && a1Ids.length && a1Ids.every((id) => (A.lessonDone ? A.lessonDone(lessons[id]) : lessons[id] && lessons[id].done)) ? 1 : 0;
    return m;
  }
  function visible(d, st) {
    if (d[3] === 'reading' || d[3] === 'dialogues' || d[3] === 'speaking') return !!(window.Learn || st[d[3]] !== undefined);
    if (d[3] === 'a1') return !!(a1Ids && a1Ids.length);
    return true;
  }

  function unionEarned() {
    const m = measures(), now = DEFS.filter((d) => m[d[3]] >= d[4]).map((d) => d[0]);
    const all = Array.from(new Set(read().concat(now)));
    return all.filter((id) => W[id]);
  }
  function earnedIds() {
    loadA1();
    const ids = unionEarned();
    write(ids);
    return ids;
  }

  function list() {
    loadA1();
    const m = measures(), st = A.allStats(), got = new Set(unionEarned());
    write(Array.from(got));
    return DEFS.filter((d) => visible(d, st) || got.has(d[0]))
      .map((d) => ({ id: d[0], emoji: d[1], name: nm(d[0]), cur: Math.min(m[d[3]], d[4]), goal: d[4], earned: got.has(d[0]) }));
  }

  function html() {
    const l = list(), n = l.filter((b) => b.earned).length;
    const sorted = l.filter((b) => b.earned).concat(l.filter((b) => !b.earned));
    return `<div class="badges" id="badgeBox"><div class="badges-head"><b>🏅 ${esc(nm('title'))}</b><span>${esc(tt('earned', { n, total: l.length }))}</span></div>
      <div class="badge-grid">${sorted.map((b) => `<div class="badge ${b.earned ? 'on' : 'off'}" title="${esc(b.name)}">
        <span class="b-emo">${b.emoji}</span><span class="b-name">${esc(b.name)}</span>
        ${b.earned ? '' : `<span class="b-prog">${b.cur}/${b.goal}</span><span class="b-bar"><i style="width:${Math.round(b.cur / b.goal * 100)}%"></i></span>`}</div>`).join('')}</div></div>`;
  }
  function rerender() {
    const box = document.getElementById('badgeBox');
    if (box) box.outerHTML = html();
  }

  // Wichtigste verdiente Abzeichen aus einer ID-Liste (Freunde)
  function topEmojis(ids, n = 3) {
    return (ids || []).filter((id) => W[id]).sort((a, b) => W[b][2] - W[a][2]).slice(0, n)
      .map((id) => `<span title="${esc(nm(id))}">${W[id][1]}</span>`).join('');
  }

  // Die wichtigsten verdienten Abzeichen (Kopfkarte im Profil)
  function top(n = 6) {
    return list().filter((b) => b.earned).sort((a, b) => W[b.id][2] - W[a.id][2]).slice(0, n);
  }
  window.Badges = { earnedIds, html, list, top, topEmojis, onDuels() { write(unionEarned()); rerender(); } };
})();
