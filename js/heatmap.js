/*
 * Lernkalender (Profil › Overview): GitHub-artige Heatmap der letzten 20 Wochen aus den zusammengeführten Tageszählungen
 * (App.allStats().days). 5 Stufen relativ zum Tagesziel, Wochentage links, Monate oben, heute umrandet, Tippen zeigt „Tue 3 Dec · 42 answers“.
 * Schnittstelle: Heatmap.html() → Markup für die Übersicht, Heatmap.bind(rootEl) nach dem Einfügen.
 */
(function () {
  'use strict';
  const A = window.App;
  const { esc } = A;
  const WEEKS = 20;
  const STR = window.I18N.dict({
    en: {
      title: 'Learning calendar', less: 'Less', more: 'More', answers: ['answer', 'answers'], noAnswers: 'no answers',
      summary: '{n} answers on {d} {days} in the last {w} weeks', day: ['day', 'days'],
      WD: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      MON: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    },
    es: {
      title: 'Calendario de aprendizaje', less: 'Menos', more: 'Más', answers: ['respuesta', 'respuestas'], noAnswers: 'sin respuestas',
      summary: '{n} respuestas en {d} {days} en las últimas {w} semanas', day: ['día', 'días'],
      WD: ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'],
      MON: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
    },
  });
  const { WD, MON } = STR;
  const fmt = (n) => Number(n).toLocaleString(window.I18N.locale);
  const mondayIndex = (d) => (d.getDay() + 6) % 7;

  // Stufe 0–4 relativ zum Tagesziel
  function level(n, goal) {
    if (!n) return 0;
    const r = n / goal;
    return r >= 1 ? 4 : r >= 0.5 ? 3 : r >= 0.25 ? 2 : 1;
  }
  function label(d, n) {
    return `${WD[mondayIndex(d)]} ${d.getDate()} ${MON[d.getMonth()]} · ${n ? fmt(n) + ' ' + STR.answers[n === 1 ? 0 : 1] : STR.noAnswers}`;
  }

  function html() {
    const days = A.allStats().days || {};
    const goal = A.S().dailyGoal || 30;
    const today = new Date(); today.setHours(12, 0, 0, 0);
    const start = new Date(today);
    start.setDate(start.getDate() - mondayIndex(today) - (WEEKS - 1) * 7); // Montag der ältesten Woche
    let cells = '', months = '', total = 0, active = 0, lastMonth = -1;
    for (let w = 0; w < WEEKS; w++) {
      const mon = new Date(start); mon.setDate(mon.getDate() + w * 7);
      // Monatsbeschriftung über der ersten Woche, deren Montag in einem neuen Monat liegt
      if (mon.getMonth() !== lastMonth && (w > 0 || mon.getDate() <= 14)) months += `<span class="hm-mon" style="grid-column:${w + 2}">${MON[mon.getMonth()]}</span>`;
      lastMonth = mon.getMonth();
      for (let r = 0; r < 7; r++) {
        const d = new Date(mon); d.setDate(d.getDate() + r);
        if (d > today) continue; // Zukunft leer lassen
        const n = days[A.dayKey(d.getTime())] || 0;
        total += n; if (n) active++;
        const isToday = d.getTime() === today.getTime();
        cells += `<button type="button" class="hm-c l${level(n, goal)}${isToday ? ' today' : ''}" style="grid-column:${w + 2};grid-row:${r + 2}" data-tip="${esc(label(d, n))}" aria-label="${esc(label(d, n))}"></button>`;
      }
    }
    const wdl = WD.map((x, i) => (i % 2 === 0 ? `<span class="hm-wd" style="grid-row:${i + 2}">${x}</span>` : '')).join('');
    return `<div class="section-title">${esc(STR.title)}</div><div class="card heatmap" id="heatmap">
      <div class="hm-scroll"><div class="hm-grid">${wdl}${months}${cells}</div></div>
      <div class="hm-tip" id="hmTip" role="status" aria-live="polite"></div>
      <div class="hm-foot"><span>${esc(STR.summary.replace('{n}', fmt(total)).replace('{d}', active).replace('{days}', STR.day[active === 1 ? 0 : 1]).replace('{w}', WEEKS))}</span>
        <span class="hm-legend">${esc(STR.less)} ${[0, 1, 2, 3, 4].map((l) => `<i class="hm-c l${l}"></i>`).join('')} ${esc(STR.more)}</span></div></div>`;
  }

  function bind() {
    const root = document.getElementById('heatmap');
    if (!root) return;
    const sc = root.querySelector('.hm-scroll'), tip = root.querySelector('#hmTip');
    // am rechten Ende (heute) beginnen – auch wenn der Reiter beim Zeichnen noch verborgen war
    sc.scrollLeft = sc.scrollWidth;
    if (window.IntersectionObserver) {
      const io = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { sc.scrollLeft = sc.scrollWidth; io.disconnect(); } });
      io.observe(sc);
    }
    let sel = null;
    root.addEventListener('click', (e) => {
      const c = e.target.closest('.hm-c[data-tip]');
      if (!c) return;
      if (sel) sel.classList.remove('sel');
      if (sel === c) { sel = null; tip.classList.remove('on'); return; }
      sel = c; c.classList.add('sel');
      tip.textContent = c.dataset.tip;
      tip.classList.add('on');
      // Tooltip über der Zelle, innerhalb des Widgets
      const rr = root.getBoundingClientRect(), cr = c.getBoundingClientRect();
      const x = Math.min(Math.max(cr.left - rr.left + cr.width / 2, tip.offsetWidth / 2 + 6), rr.width - tip.offsetWidth / 2 - 6);
      tip.style.left = x + 'px';
      tip.style.top = (cr.top - rr.top - tip.offsetHeight - 6) + 'px';
    });
  }
  window.Heatmap = { html, bind };
})();
