/*
 * Willkommensbildschirm beim ersten Start auf einem Gerät (Schlüssel conjuga:welcome):
 * 1) Sprache wählen, 2) Tagesziel, 3) Tipp „Zum Home-Bildschirm“ (nur wenn nicht schon installiert).
 * Schnittstelle: Welcome.maybeShow({ user }) – user = Name aus dem Einladungslink (für die Begrüßung).
 */
(function () {
  'use strict';
  const A = window.App, COURSE = window.COURSE, I18N = window.I18N;
  const KEY = 'conjuga:welcome';
  const esc = A.esc;
  const STR = {
    de: {
      hi: 'Hi {user}!', hello: 'Willkommen bei Conjuga!', sub: 'Drei kurze Fragen, dann geht’s los.',
      lang: 'Welche Sprache möchtest du lernen?', langSub: 'Du kannst später jederzeit wechseln.',
      goal: 'Wie viel möchtest du täglich üben?', goalSub: 'Antworten pro Tag – ein Ziel, das zu dir passt.',
      goalHint: { 10: 'locker', 20: 'regelmäßig', 30: 'ambitioniert', 50: 'intensiv' },
      a2hs: 'Als App auf den Home-Bildschirm', a2hsSub: 'So startet Conjuga wie eine echte App – auch offline.',
      step1: 'Tippe unten in Safari auf Teilen', step2: 'Wähle „Zum Home-Bildschirm“',
      next: 'Weiter', done: 'Los geht’s', back: 'Zurück',
    },
    en: {
      hi: 'Hi {user}!', hello: 'Welcome to Conjuga!', sub: 'Three quick questions, then you’re off.',
      lang: 'Which language do you want to learn?', langSub: 'You can switch any time later.',
      goal: 'How much do you want to practise daily?', goalSub: 'Answers per day – pick a goal that suits you.',
      goalHint: { 10: 'relaxed', 20: 'steady', 30: 'ambitious', 50: 'intense' },
      a2hs: 'Add it to your home screen', a2hsSub: 'Conjuga then opens like a real app – even offline.',
      step1: 'In Safari, tap Share', step2: 'Choose “Add to Home Screen”',
      next: 'Next', done: 'Let’s go', back: 'Back',
    },
  };
  const tt = (k, v) => {
    let s = (STR[I18N.lang] || STR.en)[k];
    if (s == null) s = STR.en[k];
    if (v) s = s.replace(/\{(\w+)\}/g, (m, x) => (x in v ? String(v[x]) : m));
    return s;
  };
  const goalHints = () => (STR[I18N.lang] || STR.en).goalHint;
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
    const steps = ['lang', 'goal'];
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
            return `<button type="button" class="wl-opt wl-flag ${id === course ? 'on' : ''}" data-course="${id}"><span>${c.flag}</span><b>${esc(I18N.lang === 'de' ? c.de : c.en)}</b><small>${esc(c.name)}</small></button>`;
          }).join('')}</div>`;
      }
      if (step === 'goal') {
        return `<div class="wl-ic">🎯</div><h2>${esc(tt('goal'))}</h2><p>${esc(tt('goalSub'))}</p>
          <div class="wl-grid">${[10, 20, 30, 50].map((g) => `<button type="button" class="wl-opt wl-goal ${g === goal ? 'on' : ''}" data-goal="${g}"><b>${g}</b><small>${esc(goalHints()[g])}</small></button>`).join('')}</div>`;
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
      const back = root.querySelector('#wlBack');
      if (back) back.addEventListener('click', () => { i--; render(); });
      root.querySelector('#wlNext').addEventListener('click', () => { if (i < steps.length - 1) { i++; render(); } else finish(); });
    }

    function finish() {
      markSeen();
      A.S().dailyGoal = goal;
      A.save();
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
