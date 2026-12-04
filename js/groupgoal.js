/*
 * Gemeinsames Wochenziel: Summe aller Antworten aller Nutzer in dieser Woche (Mo–So, alle Kurse), nur aus den Kurz-Statistiken von /api/friends
 * (Feld days der letzten 14 Tage) – keine Server-Änderung. Ziel = 500 × Anzahl der Nutzer. Anzeige: Fortschrittsbalken mit Beitrag je Freund,
 * als Karte im Profil (Friends) und als Zeile im Panel „Heute“ der Leiste im Tab Üben (js/motiv.js, js/today.js). Beim Erreichen einmal pro Woche eine kleine Konfetti-Animation.
 */
(function () {
  'use strict';
  const A = window.App, COURSE = window.COURSE;
  const { esc, $ } = A;
  const PER_USER = 500;
  const STR = window.I18N.dict({
    en: {
      title: 'Group goal', together: 'Together: {n} / {goal} this week', reached: 'Group goal reached – great teamwork!',
      left: '{n} to go', chip: 'Group goal', mine: 'you',
    },
    es: {
      title: 'Objetivo del grupo', together: 'Juntos: {n} / {goal} esta semana', reached: '¡Objetivo del grupo cumplido – buen trabajo en equipo!',
      left: 'faltan {n}', chip: 'Objetivo del grupo', mine: 'tú',
    },
  });
  const fmt = (n) => Number(n).toLocaleString(window.I18N.locale);
  let last = null; // zuletzt geladene Freundesliste

  function weekDays() {
    const d = new Date(); d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // Montag
    const out = [];
    for (let i = 0; i < 7; i++) { out.push(A.dayKey(d.getTime())); d.setDate(d.getDate() + 1); }
    return out;
  }
  const hue = (user) => { let h = 0; for (const c of user) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  const nice = (x) => Math.max(100, Math.round(x / 100) * 100);

  // Beiträge je Nutzer; der eigene Stand im aktuellen Kurs kommt frisch vom Gerät statt vom letzten Abgleich
  function compute(list) {
    const keys = weekDays();
    const localDays = A.allStats().days || {};
    const users = (list || []).map((f) => {
      let n = 0;
      for (const [cid, s] of Object.entries(f.courses || {})) {
        const days = f.me && cid === COURSE.id ? localDays : s.days || {};
        for (const k of keys) n += days[k] || 0;
      }
      if (f.me && !(f.courses || {})[COURSE.id]) for (const k of keys) n += localDays[k] || 0;
      return { f, n };
    });
    const total = users.reduce((a, u) => a + u.n, 0);
    const goal = nice(PER_USER * users.length);
    return { users, total, goal, reached: users.length > 1 && total >= goal };
  }

  function barHtml(g) {
    const segs = g.users.filter((u) => u.n > 0).sort((a, b) => b.n - a.n)
      .map((u) => `<i style="width:${(Math.min(u.n, g.goal) / g.goal * 100).toFixed(2)}%;background:hsl(${hue(u.f.user)} 50% 40%)" title="${esc(u.f.display)} · ${fmt(u.n)}"></i>`).join('');
    return `<div class="gg-bar${g.reached ? ' full' : ''}" role="progressbar" aria-valuemin="0" aria-valuemax="${g.goal}" aria-valuenow="${Math.min(g.total, g.goal)}">${segs}</div>`;
  }
  function cardHtml(g) {
    const S = window.Social;
    const who = g.users.slice().sort((a, b) => b.n - a.n).map((u) => `<span class="gg-who${u.n ? '' : ' zero'}">${S ? S.avatarHtml(u.f.user, u.f.display, u.f.avatar, 22) : ''}<b>${fmt(u.n)}</b></span>`).join('');
    return `<div class="gg-head"><b>${esc(STR.together.replace('{n}', fmt(g.total)).replace('{goal}', fmt(g.goal)))}</b></div>
      ${barHtml(g)}
      <div class="gg-foot">${g.reached ? `<span class="gg-done">🎉 ${esc(STR.reached)}</span>` : `<span>${esc(STR.left.replace('{n}', fmt(g.goal - g.total)))}</span>`}</div>
      <div class="gg-people">${who}</div>`;
  }

  // Konfetti einmal pro Woche und Gerät
  function celebrate(g) {
    if (!g.reached) return;
    const wk = weekDays()[0], key = 'conjuga:group:' + wk;
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch (e) { return; }
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = document.createElement('div');
    box.className = 'confetti';
    box.setAttribute('aria-hidden', 'true');
    const em = ['🎉', '✨', '🎊', '⭐', '🥳'];
    for (let i = 0; i < 24; i++) {
      const s = document.createElement('span');
      s.textContent = em[i % em.length];
      s.style.left = (Math.random() * 100).toFixed(1) + '%';
      s.style.animationDelay = (Math.random() * 0.5).toFixed(2) + 's';
      s.style.setProperty('--dx', ((Math.random() - 0.5) * 80).toFixed(0) + 'px');
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 2600);
  }

  // Zeile im Panel „Heute“ (Tab Üben); Tippen springt zur Karte in Profil › Friends
  function updateLine(g) {
    const el = $('#motivGroup');
    if (!el) return;
    const show = !!g && g.users.length > 1;
    if (show) {
      const pct = Math.min(100, Math.round(g.total / g.goal * 100));
      el.innerHTML = `<div class="tl-row"><span class="tl-ic" aria-hidden="true">${g.reached ? '🎉' : '🤝'}</span><b>${esc(STR.chip)}</b><span class="tl-n">${fmt(g.total)} / ${fmt(g.goal)}</span><span class="tl-chev" aria-hidden="true">›</span></div>
        <div class="gg-mini${g.reached ? ' full' : ''}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>`;
    } else el.innerHTML = '';
    el.classList.toggle('hidden', !show);
  }
  function renderCard(el, list) {
    if (!el) return;
    const g = compute(list);
    if (g.users.length < 2) { el.parentElement && el.parentElement.classList.add('hidden'); return; }
    el.parentElement && el.parentElement.classList.remove('hidden');
    el.innerHTML = cardHtml(g);
  }
  function update(list) {
    if (list) last = list;
    if (!last) return;
    const g = compute(last);
    updateLine(g);
    const el = $('#groupGoal');
    if (el) renderCard(el, last);
    celebrate(g);
  }
  // Rahmen für den Reiter Friends
  const sectionHtml = () => `<div class="gg-section adv"><div class="section-title">${esc(STR.title)}</div><div class="card gg-card" id="groupGoal"></div></div>`;

  window.GroupGoal = { compute, update, sectionHtml, refresh: () => update() };
  const line = $('#motivGroup');
  if (line) line.addEventListener('click', () => { A.motivClose(); A.openProfile('friends', '#groupGoal'); });
})();
