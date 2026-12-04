/*
 * Willkommensbildschirm beim ersten Start auf einem Gerät (Schlüssel conjuga:welcome):
 * 1) Sprache wählen, 2) Tagesziel, 3) Voll oder einfacher Modus (Standard: voll), 4) Tipp „Zum Home-Bildschirm“ (nur wenn nicht schon installiert).
 * Schnittstelle: Welcome.maybeShow({ user }) – user = Name aus dem Einladungslink (für die Begrüßung).
 */
(function () {
  'use strict';
  const A = window.App, COURSE = window.COURSE, I18N = window.I18N;
  const KEY = 'conjuga:welcome';
  const esc = A.esc;
  const STR = I18N.dict({
    en: {
      hi: 'Hi {user}!', hello: 'Welcome to él ías!', sub: 'Three quick questions, then you’re off.',
      lang: 'Which language do you want to learn?', langSub: 'You can switch any time later.',
      goal: 'How much do you want to practise daily?', goalSub: 'Answers per day – pick a goal that suits you.',
      goalHint: { 10: 'relaxed', 20: 'steady', 30: 'ambitious', 50: 'intense' },
      mode: 'How much do you want to see?', modeSub: 'You can change this any time in Profile › Settings.',
      modeFull: 'Everything', modeFullSub: 'all practice modes, daily riddle, duels, statistics', modeSimple: 'Simple', modeSimpleSub: 'just the essentials: review, cards, lessons',
      a2hs: 'Add it to your home screen', a2hsSub: 'él ías then opens like a real app – even offline.',
      step1: 'In Safari, tap Share', step2: 'Choose “Add to Home Screen”',
      next: 'Next', done: 'Let’s go', back: 'Back',
    },
    es: {
      hi: '¡Hola {user}!', hello: '¡Bienvenido a él ías!', sub: 'Tres preguntas rápidas y ya está.',
      lang: '¿Qué idioma quieres aprender?', langSub: 'Puedes cambiarlo cuando quieras.',
      goal: '¿Cuánto quieres practicar al día?', goalSub: 'Respuestas al día – elige un objetivo que te venga bien.',
      goalHint: { 10: 'relajado', 20: 'constante', 30: 'ambicioso', 50: 'intenso' },
      mode: '¿Cuánto quieres ver?', modeSub: 'Puedes cambiarlo cuando quieras en Perfil › Ajustes.',
      modeFull: 'Todo', modeFullSub: 'todos los modos, enigma diario, duelos, estadísticas', modeSimple: 'Simple', modeSimpleSub: 'solo lo esencial: repaso, tarjetas, lecciones',
      a2hs: 'Añádela a tu pantalla de inicio', a2hsSub: 'Así él ías se abre como una app de verdad – incluso sin conexión.',
      step1: 'En Safari, toca Compartir', step2: 'Elige “Añadir a pantalla de inicio”',
      next: 'Siguiente', done: 'Vamos', back: 'Atrás',
    },
  });
  const tt = (k, v) => {
    let s = STR[k];
    if (v) s = s.replace(/\{(\w+)\}/g, (m, x) => (x in v ? String(v[x]) : m));
    return s;
  };
  const goalHints = () => STR.goalHint;
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;

  function seen() { try { return !!localStorage.getItem(KEY); } catch (e) { return true; } }
  function markSeen() { try { localStorage.setItem(KEY, '1'); } catch (e) { /* kein Speicher */ } }

  function maybeShow(opts) {
    opts = opts || {};
    if (seen()) return;
    // Wer schon geübt hat (Update einer bestehenden Installation), braucht keine Einführung
    const tot = (A.state.stats && A.state.stats.total) || {};
    if ((tot.r || 0) + (tot.w || 0) > 0) { markSeen(); return; }
    if (document.getElementById('welcome')) return;
    show(opts.user);
  }

  function show(user) {
    let course = COURSE.id;
    let goal = [10, 20, 30, 50].includes(A.S().dailyGoal) ? A.S().dailyGoal : 30;
    let simple = false;
    const steps = ['lang', 'goal', 'mode'];
    if (!standalone()) steps.push('a2hs');
    let i = 0;

    const root = document.createElement('div');
    root.id = 'welcome';
    root.className = 'welcome';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    document.body.appendChild(root);
    document.body.classList.add('welcome-open');

    function body(step) {
      if (step === 'lang') {
        return `<div class="wl-ic">🌍</div><h2>${esc(tt('lang'))}</h2><p>${esc(tt('langSub'))}</p>
          <div class="wl-grid">${COURSE.ORDER.map((id) => {
            const c = COURSE.ALL[id];
            return `<button type="button" class="wl-opt wl-flag ${id === course ? 'on' : ''}" data-course="${id}"><span>${c.flag}</span><b>${esc(I18N.courseName(id))}</b><small>${esc(I18N.courseSub(id))}</small></button>`;
          }).join('')}</div>`;
      }
      if (step === 'goal') {
        return `<div class="wl-ic">🎯</div><h2>${esc(tt('goal'))}</h2><p>${esc(tt('goalSub'))}</p>
          <div class="wl-grid">${[10, 20, 30, 50].map((g) => `<button type="button" class="wl-opt wl-goal ${g === goal ? 'on' : ''}" data-goal="${g}"><b>${g}</b><small>${esc(goalHints()[g])}</small></button>`).join('')}</div>`;
      }
      if (step === 'mode') {
        return `<div class="wl-ic">🧭</div><h2>${esc(tt('mode'))}</h2><p>${esc(tt('modeSub'))}</p>
          <div class="wl-grid">${[[false, '🧰', 'modeFull'], [true, '🌿', 'modeSimple']].map(([v, ic, k]) => `<button type="button" class="wl-opt wl-mode ${v === simple ? 'on' : ''}" data-simple="${v ? 1 : 0}"><span>${ic}</span><b>${esc(tt(k))}</b><small>${esc(tt(k + 'Sub'))}</small></button>`).join('')}</div>`;
      }
      return `<div class="wl-ic">📲</div><h2>${esc(tt('a2hs'))}</h2><p>${esc(tt('a2hsSub'))}</p>
        <ol class="wl-tip"><li><span class="wl-share"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M8 7l4-4 4 4"/><path d="M6 11H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1"/></svg></span>${esc(tt('step1'))}</li>
        <li><span class="wl-share">＋</span>${esc(tt('step2'))}</li></ol>`;
    }

    function render() {
      const head = i === 0
        ? `<div class="wl-hello"><b>${esc(user ? tt('hi', { user: user.charAt(0).toUpperCase() + user.slice(1) }) : tt('hello'))}</b>${user ? `<span>${esc(tt('hello'))}</span>` : `<span>${esc(tt('sub'))}</span>`}</div>`
        : '<div class="wl-hello"></div>';
      root.innerHTML = `<div class="wl-inner">${head}<div class="wl-body">${body(steps[i])}</div>
        <div class="wl-foot"><div class="wl-dots">${steps.map((_, k) => `<i class="${k === i ? 'cur' : ''}"></i>`).join('')}</div>
        <div class="wl-btns">${i > 0 ? `<button type="button" class="btn" id="wlBack">${esc(tt('back'))}</button>` : ''}
        <button type="button" class="btn primary" id="wlNext">${esc(tt(i === steps.length - 1 ? 'done' : 'next'))}</button></div></div></div>`;
      root.querySelectorAll('[data-course]').forEach((b) => b.addEventListener('click', () => {
        course = b.dataset.course;
        root.querySelectorAll('[data-course]').forEach((x) => x.classList.toggle('on', x === b));
      }));
      root.querySelectorAll('[data-goal]').forEach((b) => b.addEventListener('click', () => {
        goal = +b.dataset.goal;
        root.querySelectorAll('[data-goal]').forEach((x) => x.classList.toggle('on', x === b));
      }));
      root.querySelectorAll('[data-simple]').forEach((b) => b.addEventListener('click', () => {
        simple = b.dataset.simple === '1';
        root.querySelectorAll('[data-simple]').forEach((x) => x.classList.toggle('on', x === b));
      }));
      const back = root.querySelector('#wlBack');
      if (back) back.addEventListener('click', () => { i--; render(); });
      root.querySelector('#wlNext').addEventListener('click', () => { if (i < steps.length - 1) { i++; render(); } else finish(); });
    }

    function finish() {
      markSeen();
      A.S().dailyGoal = goal;
      A.save();
      if (simple && window.Theme && window.Theme.setSimple) window.Theme.setSimple(true);
      root.remove();
      document.body.classList.remove('welcome-open');
      A.renderScore();
      if (course !== COURSE.id) {
        // Neuer Kurs hat eigenen Speicher → Tagesziel mitgeben; ?course= aus der Adresse entfernen, sonst gewinnt es beim Neuladen
        try { localStorage.setItem('conjuga:welcomeGoal', String(goal)); } catch (e) { /* kein Speicher */ }
        COURSE.select(course);
        history.replaceState(null, '', location.pathname + location.search.replace(/([?&])course=[a-z]{2}\b&?/, '$1').replace(/[?&]$/, '') + location.hash);
        location.reload();
      }
    }
    render();
  }

  window.Welcome = { maybeShow };
})();
