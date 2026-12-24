/*
 * Freunde, Profil und Verwaltung (nur mit Anmeldung am Conjuga-Server).
 * - Rangliste der Woche über alle Kurse, „heute geübt“-Zeile im Tab „Üben“
 * - Profil: Anzeigename, Profilbild (wird im Browser auf 160×160 JPEG verkleinert), Rangliste ein/aus
 * - Admin: Freunde einladen (Link teilen), neuen Code erzeugen, Zugang entfernen
 * Hängt sich über App (js/app.js) in den Tab „Profil“ (intern „stats“) ein: Kopfkarte, Reiter Friends und Settings.
 */
(function () {
  'use strict';
  const A = window.App, COURSE = window.COURSE, Sync = window.Sync, I18N = window.I18N;
  const { esc, $ } = A;
  const STR = I18N.dict({
    en: {
      friends: 'Friends', week: 'Week', today: 'today', you: 'you', noFriends: 'No other users yet – invite your friends!',
      profile: 'Profile', displayName: 'Display name', inRanking: 'Show me in the ranking', photo: 'Change photo', removePhoto: 'Remove photo',
      admin: 'Invite friends', namePh: 'name (a–z, 0–9)', invite: 'Invite', inviteFor: 'Invite link for {name}:',
      share: 'Share', copy: 'Copy', copied: 'Copied ✓', newCode: 'New code', remove: 'Remove',
      removeConfirm: 'Remove access for “{name}”? Their progress stays on the server.',
      newCodeConfirm: 'Create a new code for “{name}”? The old link will stop working.',
      never: 'never', lastActive: 'last {when}', loadFail: 'Could not load: {msg}', todayLine: 'today',
      inviteText: 'Learn languages with me on él ías:',
      guest: 'Guest', signInCta: 'Sign in to sync & join friends', signInHint: 'Your progress is saved on this device only.',
      editName: 'Edit display name', namePh2: 'Your name', allBadges: 'All badges', noBadges: 'No badges yet – a 3-day streak is the first one.',
      goalAria: 'Daily goal: {n} of {goal}', streakAria: '{n} day streak', course: 'Change course', loading: 'Loading …', retry: 'Try again',
      ranking: 'This week', lastWeek: 'Last week', answers: 'answers', days: 'active days', words: 'new words', lessons: 'lessons', rank: 'Rank {n} of {total}',
      weeklyEmpty: 'Practice this week – your recap shows up here next Monday.', friendsSignedOut: 'Sign in to see your friends, the weekly ranking and to challenge them to duels.',
      signIn: 'Sign in', noFriends2: 'You are the only one here so far. Friends are invited by the admin and then show up here.', photoCard: 'Profile photo',
      textSize: 'Text size', sizeNormal: 'Normal', sizeLarge: 'Large', sizeXlarge: 'Extra large',
      appearance: 'Appearance', modeSystem: 'System', modeLight: 'Light', modeDark: 'Dark', themeGroup: 'Color theme',
      appErrors: 'App errors ({n})', clear: 'Clear', noErrors: 'No errors reported.', clearConfirm: 'Clear all error reports?',
      status: 'Server status', refresh: 'Refresh', asOf: 'As of {time}', stBackup: 'Backup', stBackupOk: 'OK · {when}', stBackupOld: 'Last success {when} – older than 36 h!',
      stBackupFail: 'Failed {when}: {msg}', stBackupNone: 'No backup recorded yet', stDisk: 'SD card', stDiskVal: '{free} free of {total}',
      stMem: 'Memory', stMemVal: '{free} MB free of {total} MB', stData: 'User data', stTemp: 'Temperature', stUp: 'Pi running for',
      stServer: 'App server restarted', stVersion: 'App version', stLoadErr: 'Status unavailable.',
      reports: 'Reported mistakes ({n})', noReports: 'Nothing reported.', clearReportsConfirm: 'Clear all reported mistakes?', resolve: '✓ Done', copyJson: 'Copy as JSON', copied: 'Copied – paste it into a file and run node tools/feedback.mjs <file>.', kindWord: 'Word', kindEx: 'Exercise',
      photoHint: 'Friends see your photo and name in the ranking.', share2: 'Share', raceBest: 'Race best',
      practisedToday: '{names} practised today', practisedToday1: '{names} practised today', andMore: '+{n}', badgesN: '{n} badges – show all', badgesWord: 'badges', badgesWord1: 'badge',
      simpleMode: 'Simple mode', simpleHint: 'Only the essentials: the review quiz, vocabulary cards, lessons, your pet and the ranking. Everything else is just hidden – your progress is kept. Switch it off to see everything again.',
    },
    es: {
      friends: 'Amigos', week: 'Semana', today: 'hoy', you: 'tú', noFriends: 'Aún no hay otros usuarios – ¡invita a tus amigos!',
      profile: 'Perfil', displayName: 'Nombre visible', inRanking: 'Mostrarme en la clasificación', photo: 'Cambiar foto', removePhoto: 'Quitar foto',
      admin: 'Invitar amigos', namePh: 'nombre (a–z, 0–9)', invite: 'Invitar', inviteFor: 'Enlace de invitación para {name}:',
      share: 'Compartir', copy: 'Copiar', copied: 'Copiado ✓', newCode: 'Código nuevo', remove: 'Quitar',
      removeConfirm: '¿Quitar el acceso de “{name}”? Su progreso se queda en el servidor.',
      newCodeConfirm: '¿Crear un código nuevo para “{name}”? El enlace anterior dejará de funcionar.',
      never: 'nunca', lastActive: 'última vez {when}', loadFail: 'No se pudo cargar: {msg}', todayLine: 'hoy',
      inviteText: 'Aprende idiomas conmigo en él ías:',
      guest: 'Invitado', signInCta: 'Inicia sesión para sincronizar y unirte a tus amigos', signInHint: 'Tu progreso solo se guarda en este dispositivo.',
      editName: 'Editar nombre visible', namePh2: 'Tu nombre', allBadges: 'Todas las insignias', noBadges: 'Aún no hay insignias – una racha de 3 días es la primera.',
      goalAria: 'Objetivo diario: {n} de {goal}', streakAria: 'Racha de {n} días', course: 'Cambiar de curso', loading: 'Cargando …', retry: 'Reintentar',
      ranking: 'Esta semana', lastWeek: 'Semana pasada', answers: 'respuestas', days: 'días activos', words: 'palabras nuevas', lessons: 'lecciones', rank: 'Puesto {n} de {total}',
      weeklyEmpty: 'Practica esta semana – tu resumen aparecerá aquí el próximo lunes.', friendsSignedOut: 'Inicia sesión para ver a tus amigos, la clasificación semanal y retarlos a duelos.',
      signIn: 'Iniciar sesión', noFriends2: 'Por ahora eres el único aquí. El administrador invita a los amigos y luego aparecen aquí.', photoCard: 'Foto de perfil',
      textSize: 'Tamaño del texto', sizeNormal: 'Normal', sizeLarge: 'Grande', sizeXlarge: 'Muy grande',
      appearance: 'Apariencia', modeSystem: 'Sistema', modeLight: 'Claro', modeDark: 'Oscuro', themeGroup: 'Tema de color',
      appErrors: 'Errores de la app ({n})', clear: 'Borrar', noErrors: 'No hay errores registrados.', clearConfirm: '¿Borrar todos los informes de errores?',
      status: 'Estado del servidor', refresh: 'Actualizar', asOf: 'Actualizado a las {time}', stBackup: 'Copia de seguridad', stBackupOk: 'OK · {when}', stBackupOld: 'Último éxito {when} – ¡hace más de 36 h!',
      stBackupFail: 'Falló {when}: {msg}', stBackupNone: 'Todavía no hay copias registradas', stDisk: 'Tarjeta SD', stDiskVal: '{free} libres de {total}',
      stMem: 'Memoria', stMemVal: '{free} MB libres de {total} MB', stData: 'Datos de usuarios', stTemp: 'Temperatura', stUp: 'Pi encendido desde hace',
      stServer: 'Servidor reiniciado', stVersion: 'Versión de la app', stLoadErr: 'Estado no disponible.',
      reports: 'Errores reportados ({n})', noReports: 'No hay nada reportado.', clearReportsConfirm: '¿Borrar todos los errores reportados?', resolve: '✓ Hecho', copyJson: 'Copiar como JSON', copied: 'Copiado: pégalo en un archivo y ejecuta node tools/feedback.mjs <archivo>.', kindWord: 'Palabra', kindEx: 'Ejercicio',
      photoHint: 'Tus amigos ven tu foto y tu nombre en la clasificación.', share2: 'Compartir', raceBest: 'Mejor carrera',
      practisedToday: '{names} han practicado hoy', practisedToday1: '{names} ha practicado hoy', andMore: '+{n}', badgesN: '{n} insignias – ver todas', badgesWord: 'insignias', badgesWord1: 'insignia',
      simpleMode: 'Modo simple', simpleHint: 'Solo lo esencial: el cuestionario de repaso, las tarjetas de vocabulario, las lecciones, tu mascota y la clasificación. Lo demás solo se oculta – tu progreso se conserva. Desactívalo para verlo todo de nuevo.',
    },
  });
  const tt = (k, v) => {
    let s = STR[k] || k;
    if (v) s = s.replace(/\{(\w+)\}/g, (m, x) => (x in v ? String(v[x]) : m));
    return s;
  };

  const THEME_ES = { terracotta: 'Terracota', ocean: 'Océano', forest: 'Bosque', lavender: 'Lavanda', mono: 'Mono', sunset: 'Atardecer' };

  let me = null;        // { user, admin, profile }
  let friends = null;   // Antwort von /api/friends
  let lastFriendsLoad = 0;

  // ——— Hilfen ———
  function avatarHtml(user, display, avatar, size = 36) {
    if (avatar) return `<img class="avatar" style="width:${size}px;height:${size}px" src="api/avatar/${encodeURIComponent(user)}?v=${avatar}" alt="">`;
    let h = 0;
    for (const c of user) h = (h * 31 + c.charCodeAt(0)) % 360;
    const init = (display || user).trim().slice(0, 1).toUpperCase();
    return `<span class="avatar initials" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.45)}px;background:hsl(${h} 50% 36%)">${esc(init)}</span>`;
  }
  // Kennzahlen aus den Kurz-Statistiken aller Kurse; „heute“/„Woche“ immer relativ zu jetzt
  function figures(courses) {
    let today = 0, week = 0, streak = 0;
    const todayKey = A.dayKey(), yKey = A.dayKey(Date.now() - 864e5);
    for (const s of Object.values(courses || {})) {
      const days = s.days || {};
      today += days[todayKey] || 0;
      for (let i = 0; i < 7; i++) week += days[A.dayKey(Date.now() - i * 864e5)] || 0;
      // Serie nur zählen, wenn zuletzt heute oder gestern geübt wurde
      if ((days[todayKey] || 0) >= (s.goal || 1) || (days[yKey] || 0) >= (s.goal || 1)) streak = Math.max(streak, s.streak || 0);
    }
    return { today, week, streak, flags: Object.keys(courses || {}).map((c) => COURSE.ALL[c] && COURSE.ALL[c].flag).join('') };
  }
  function ago(ts) {
    if (!ts) return tt('never');
    const d = Math.round((A.startOfDay() - A.startOfDay(ts * 1000)) / 864e5);
    return d <= 0 ? tt('today') : new Date(ts * 1000).toLocaleDateString(I18N.locale, { day: 'numeric', month: 'short' });
  }

  async function loadMe() {
    if (!Sync.load()) { me = null; return null; }
    me = await Sync.request('me');
    return me;
  }
  async function loadFriends(force) {
    if (!Sync.load()) return null;
    if (!force && friends && Date.now() - lastFriendsLoad < 60e3) return friends;
    friends = await Sync.request('friends');
    lastFriendsLoad = Date.now();
    return friends;
  }

  // ——— „Heute geübt“-Zeile im Tab Üben ———
  async function renderFriendsLine() {
    const el = $('#friendsLine');
    if (!el) return;
    try {
      const list = await loadFriends();
      if (window.GroupGoal) window.GroupGoal.update(list);
      const active = (list || []).filter((f) => !f.me).map((f) => ({ f, n: figures(f.courses).today })).filter((x) => x.n > 0)
        .sort((a, b) => b.n - a.n).slice(0, 3);
      if (!active.length) { el.classList.add('hidden'); return; }
      const all = (list || []).filter((f) => !f.me && figures(f.courses).today > 0).length;
      const names = active.map(({ f }) => `<b>${esc(f.display)}</b>`).join(', ') + (all > active.length ? ` ${esc(tt('andMore', { n: all - active.length }))}` : '');
      el.innerHTML = `<div class="tl-row"><span class="tl-ic" aria-hidden="true">👥</span><span class="tl-t">${tt(all === 1 ? 'practisedToday1' : 'practisedToday', { names })}</span><span class="tl-chev" aria-hidden="true">›</span></div>`;
      el.classList.remove('hidden');
    } catch (e) { el.classList.add('hidden'); }
  }
  $('#friendsLine')?.addEventListener('click', () => { A.motivClose(); A.openProfile('friends'); });

  // ——— Tab Profil: Kopfkarte ———
  function ring(n, goal) {
    const r = 26, c = 2 * Math.PI * r, f = Math.min(1, n / goal);
    return `<svg class="ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="ring-bg"/><circle cx="32" cy="32" r="${r}" class="ring-fg ${n >= goal ? 'full' : ''}" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/></svg>
      <span class="ring-txt"><b>${Math.min(n, goal)}</b><small>/${goal}</small></span>`;
  }
  function headHtml() {
    const cfg = Sync.load(), signed = !!cfg;
    const p = signed && me ? me.profile : null;
    const user = (me && me.user) || (cfg && cfg.user) || '';
    const name = signed ? (p ? p.display : user) : tt('guest');
    const goal = A.S().dailyGoal || 30, days = A.allStats().days || {};
    const today = days[A.dayKey()] || 0, streak = A.dayStreak(days, goal);
    const nBadges = window.Badges ? window.Badges.list().filter((b) => b.earned).length : 0;
    return `<div class="ph-top">
        <button class="avatar-btn big" id="avatarBtn" aria-label="${esc(signed ? tt('photo') : tt('signInCta'))}">${avatarHtml(user || 'guest', name, p && p.avatar, 64)}${signed ? '<span class="cam" aria-hidden="true">📷</span>' : ''}</button>
        <div class="ph-info">
          <button class="ph-name" id="nameBtn" aria-label="${esc(tt('editName'))}"><span>${esc(name)}</span><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button>
          <div class="ph-meta"><span class="ph-chip static" aria-label="${esc(tt('streakAria', { n: streak }))}">🔥 ${streak}</span></div>
        </div>
        <div class="ring-wrap" role="img" aria-label="${esc(tt('goalAria', { n: Math.min(today, goal), goal }))}">${ring(today, goal)}</div>
      </div>
      ${signed ? '' : `<button class="btn primary block ph-cta" id="signInCta">${esc(tt('signInCta'))}</button>`}
      ${window.Badges ? `<button class="ph-badges" id="badgesBtn" aria-label="${esc(tt('badgesN', { n: nBadges }))}"><span class="ph-b-n">🏅 ${nBadges} <small>${esc(tt(nBadges === 1 ? 'badgesWord1' : 'badgesWord'))}</small></span><span class="ph-all">›</span></button>` : ''}
      <input type="file" id="avatarFile" accept="image/*" hidden>`;
  }
  async function saveProfile(changes) {
    me.profile = await Sync.request('profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(changes) });
    friends = null;
    refresh();
  }
  const toAccount = () => A.openProfile('settings', '#accountTitle');
  function renderHead() {
    const el = $('#profHead');
    if (!el) return;
    el.innerHTML = headHtml();
    const signed = !!Sync.load();
    $('#signInCta')?.addEventListener('click', toAccount);
    $('#badgesBtn')?.addEventListener('click', () => A.openProfile('overview', '#allBadges'));
    $('#avatarBtn').addEventListener('click', () => (signed && me ? $('#avatarFile').click() : toAccount()));
    $('#nameBtn').addEventListener('click', () => {
      if (!signed || !me) { toAccount(); return; }
      const btn = $('#nameBtn');
      const inp = document.createElement('input');
      inp.className = 'ph-name-input';
      inp.maxLength = 40;
      inp.value = me.profile.display;
      inp.placeholder = tt('namePh2');
      inp.setAttribute('aria-label', tt('editName'));
      inp.setAttribute('enterkeyhint', 'done');
      btn.replaceWith(inp);
      inp.focus({ preventScroll: true });
      inp.select();
      let done = false;
      const finish = (save) => {
        if (done) return;
        done = true;
        const v = inp.value.trim();
        if (save && v && v !== me.profile.display) saveProfile({ display: v }).catch((e) => { alert(tt('loadFail', { msg: e.message })); renderHead(); });
        else renderHead();
      };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } else if (e.key === 'Escape') { done = true; renderHead(); } });
      inp.addEventListener('blur', () => finish(true));
    });
    $('#avatarFile').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const blob = await resizeImage(file, 160);
        me.profile = await Sync.request('avatar', { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
        friends = null;
        refresh();
      } catch (err) { alert(tt('loadFail', { msg: err.message })); }
    });
  }

  // ——— Reiter „Friends“ ———
  function friendsHtml() {
    if (!Sync.load()) {
      me = null; friends = null;
      return `<div class="card empty-card"><div class="empty-ic">👥</div><p>${esc(tt('friendsSignedOut'))}</p>
        <button class="btn primary" data-open-seg="settings" data-target="#accountTitle">${esc(tt('signIn'))}</button></div>`;
    }
    return `${window.GroupGoal ? window.GroupGoal.sectionHtml() : ''}<div class="section-title${window.GroupGoal ? '' : ' first'}">${esc(tt('friends'))} · ${esc(tt('ranking'))}</div><div class="card friends-card" id="friendsCard"><p class="loading"><i class="spin"></i>${esc(tt('loading'))}</p></div>
      ${window.Duels ? window.Duels.statsHtml() : ''}
      <div class="adv"><div class="section-title">${esc(tt('lastWeek'))}</div><div class="card weekly-info" id="friendsWeekly"></div></div>
      <div id="adminWrap"></div>`;
  }
  // ——— Reiter „Settings“: Profilfoto ———
  function settingsHtml() {
    // Darstellung steht immer im Reiter (wird in bindStats unter „I'm learning“ verschoben)
    const ap = `<div id="appearanceWrap"><div class="section-title">${esc(tt('appearance'))}</div><div class="card appearance-card" id="appearanceCard"></div></div>`;
    if (!Sync.load()) return ap;
    return ap + `<div class="adv"><div class="section-title">${esc(tt('photoCard'))}</div><div class="card profile-card" id="profileCard"></div></div>`;
  }

  // ——— Darstellung: Farbthema + System/Hell/Dunkel ———
  function renderAppearance() {
    const el = $('#appearanceCard'), T = window.Theme;
    if (!el || !T) return;
    const wrap = $('#appearanceWrap'), course = $('#courseCard');
    if (wrap && course && course.nextElementSibling !== wrap) course.after(wrap);
    const cur = T.getTheme(), mode = T.getMode(), dark = T.effective(mode) === 'dark';
    el.innerHTML = `<div class="theme-grid" role="radiogroup" aria-label="${esc(tt('themeGroup'))}">${Object.entries(T.THEMES).map(([id, [name, l, d]]) => {
      const c = dark ? d : l;
      return `<button type="button" class="theme-swatch${id === cur ? ' on' : ''}" role="radio" aria-checked="${id === cur}" data-theme-id="${id}">
        <span class="sw-prev" style="background:${c[0]}"><span class="sw-card" style="background:${c[1]}"><i style="background:${c[2]}"></i></span><span class="sw-dot" style="background:${c[2]}"></span><span class="sw-check" aria-hidden="true">✓</span></span>
        <span class="sw-name">${esc(I18N.lang === 'es' ? THEME_ES[id] || name : name)}</span></button>`;
    }).join('')}</div>
      <div class="segmented" id="modeSegAp" role="radiogroup">${T.MODES.map((m) => `<button type="button" role="radio" aria-checked="${m === mode}" class="${m === mode ? 'on' : ''}" data-mode-id="${m}">${esc(tt('mode' + m[0].toUpperCase() + m.slice(1)))}</button>`).join('')}</div>
      ${T.SIZES ? `<div class="ap-label">${esc(tt('textSize'))}</div><div class="segmented size-seg" role="radiogroup" aria-label="${esc(tt('textSize'))}">${T.SIZES.map((z) => `<button type="button" role="radio" aria-checked="${z === T.getSize()}" class="${z === T.getSize() ? 'on' : ''}" data-size-id="${z}">${esc(tt('size' + z[0].toUpperCase() + z.slice(1)))}</button>`).join('')}</div>` : ''}
      ${T.setSimple ? `<button type="button" class="switch-row" id="simpleSwitch" role="switch" aria-checked="${T.getSimple()}"><span class="sw-txt"><b>${esc(tt('simpleMode'))}</b><small>${esc(tt('simpleHint'))}</small></span><span class="sw-track" aria-hidden="true"><i></i></span></button>` : ''}`;
    el.querySelectorAll('[data-theme-id]').forEach((b) => b.addEventListener('click', () => { T.setTheme(b.dataset.themeId); renderAppearance(); }));
    el.querySelectorAll('[data-mode-id]').forEach((b) => b.addEventListener('click', () => { T.setMode(b.dataset.modeId); renderAppearance(); }));
    $('#simpleSwitch')?.addEventListener('click', () => { T.setSimple(!T.getSimple()); renderAppearance(); });
    el.querySelectorAll('[data-size-id]').forEach((b) => b.addEventListener('click', () => { T.setSize(b.dataset.sizeId); renderAppearance(); }));
  }

  // Abzeichen der Freunde (Vereinigung über alle Kurse): Anzahl + die wichtigsten
  function badgeLine(f) {
    if (!window.Badges) return '';
    const ids = Array.from(new Set(Object.values(f.courses || {}).flatMap((s) => s.badges || [])));
    return ids.length ? ` · 🏅${ids.length} ${window.Badges.topEmojis(ids, 3)}` : '';
  }

  // Bestwert im Zeitrennen (js/race.js) im aktuellen Kurs; der eigene Wert kommt frisch vom Gerät
  function raceLine(f) {
    const mine = f.me && A.allStats().race ? A.allStats().race.best : 0;
    const b = Math.max(mine || 0, ((f.courses || {})[COURSE.id] || {}).raceBest || 0);
    return b ? ` · <span class="race-badge" title="${esc(tt('raceBest'))} (${esc(COURSE.name)})">⏱ ${b}</span>` : '';
  }
  function renderFriends() {
    if (window.GroupGoal && friends) window.GroupGoal.update(friends);
    const el = $('#friendsCard');
    if (!el || !friends) return;
    // alle Nutzer, auch ohne Aktivität; sortiert nach Woche, Serie, Name
    const rows = friends.map((f) => ({ f, ...figures(f.courses) }))
      .sort((a, b) => b.week - a.week || b.streak - a.streak || a.f.display.localeCompare(b.f.display));
    if (rows.length <= 1) { el.innerHTML = `<div class="empty-inline"><div class="empty-ic">👥</div><p>${esc(tt('noFriends2'))}</p></div>`; return; }
    const duels = !!window.Duels && !A.simple();
    const head = `<div class="rk-row rk-head${duels ? '' : ' no-duel'}"><span></span><span></span><span></span><span>${esc(tt('week'))}</span><span>${esc(tt('today'))}</span><span>🔥</span>${duels ? '<span></span>' : ''}</div>`;
    el.innerHTML = `<div class="ranking rk">${head}` + rows.map((r, i) => {
      const pet = window.Pet && window.Pet.parts ? window.Pet.parts(r.f) : null;
      // Zeile 2: Haustier-Name · Abzeichen · Bestwert Zeitrennen (Helfer liefern „ · …“)
      const l2 = [pet ? `<span class="rk-petname">${esc(pet.name)}</span>` : '', badgeLine(r.f).replace(/^ · /, '').replace(/^(🏅\d+).*$/u, '$1'), raceLine(r.f).replace(/^ · /, '')].filter(Boolean).join(' · ');
      return `<div class="rk-row${r.f.me ? ' me' : ''}${duels ? '' : ' no-duel'}"><span class="rk-pos">${i + 1}</span>
        <span class="rk-av">${avatarHtml(r.f.user, r.f.display, r.f.avatar, 38)}${pet ? `<span class="rk-pet ${pet.mood}" title="${esc(pet.title)}">${pet.svg}</span>` : ''}</span>
        <span class="rk-who"><span class="rk-l1"><b${r.f.me ? ` title="${esc(tt('you'))}"` : ''}>${esc(r.f.display)}</b><span class="rk-flags">${r.flags}</span></span>${l2 ? `<span class="rk-l2">${l2}</span>` : ''}</span>
        <span class="rk-n">${r.week}</span><span class="rk-n">${r.today}</span><span class="rk-n">${r.streak}</span>
        ${duels ? `<span class="rk-duel">${r.f.me ? '' : `<button class="duel-btn" data-duel="${esc(r.f.user)}" title="${esc(window.Duels.label())}" aria-label="${esc(window.Duels.label())}">⚔️</button>`}</span>` : ''}</div>`;
    }).join('') + '</div>';
    el.querySelectorAll('[data-duel]').forEach((b) => b.addEventListener('click', () => window.Duels.challenge(b.dataset.duel)));
  }

  function renderProfile() {
    const el = $('#profileCard');
    if (!el || !me) return;
    const p = me.profile;
    el.innerHTML = `<div class="profile-row">${avatarHtml(me.user, p.display, p.avatar, 52)}<p class="hint">${esc(tt('photoHint'))}</p></div>
      <div class="sync-actions"><button class="btn" id="photoBtn">${esc(tt('photo'))}</button>${p.avatar ? `<button class="btn ghost danger-text" id="avatarRemove">${esc(tt('removePhoto'))}</button>` : ''}</div>`;
    $('#photoBtn').addEventListener('click', () => $('#avatarFile').click());
    $('#avatarRemove')?.addEventListener('click', async () => {
      me.profile = await Sync.request('avatar', { method: 'DELETE' });
      friends = null;
      refresh();
    });
  }

  // Bild quadratisch zuschneiden und verkleinern → JPEG-Blob (klein genug für den Pi)
  async function resizeImage(file, size) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('image')); i.src = url; });
      const s = Math.min(img.naturalWidth, img.naturalHeight);
      const c = document.createElement('canvas');
      c.width = c.height = size;
      c.getContext('2d').drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
      return await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.85));
    } finally { URL.revokeObjectURL(url); }
  }

  let inviteCourse = COURSE.id; // Sprache, in der der Einladungslink startet

  async function renderErrors() {
    const box = $('#errLog');
    if (!box) return;
    const list = await Sync.request('admin/errors');
    const when = (t) => new Date(t * 1000).toLocaleString(I18N.lang === 'es' ? I18N.locale : [], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    box.innerHTML = `<div class="err-head"><b>${esc(tt('appErrors', { n: list.length }))}</b>${list.length ? `<button class="btn ghost small danger-text" id="errClear">${esc(tt('clear'))}</button>` : ''}</div>
      ${list.length ? `<ul class="err-list">${list.map((e) => `<li><details><summary><small>${esc(when(e.t))} · ${esc(e.user)} · ${esc(e.course || '')}</small>
        <span class="err-msg">${esc(e.message)}</span><small>${esc(e.source || '')}${e.line ? ':' + e.line : ''}</small></summary>
        <pre>${esc(e.stack || '(no stack)')}\n${esc(e.version || '')} ${esc(e.path || '')}\n${esc(e.ua || '')}</pre></details></li>`).join('')}</ul>` : `<p class="hint">${esc(tt('noErrors'))}</p>`}`;
    $('#errClear')?.addEventListener('click', async () => {
      if (!confirm(tt('clearConfirm'))) return;
      await Sync.request('admin/errors', { method: 'DELETE' });
      renderErrors();
    });
  }

  // Zustand des Pi: Backup, Speicher, Arbeitsspeicher, Laufzeit (GET /api/admin/status)
  async function renderStatus() {
    const box = $('#srvStatus');
    if (!box) return;
    let st;
    try { st = await Sync.request('admin/status'); } catch (e) { box.innerHTML = `<p class="hint">${esc(tt('stLoadErr'))}</p>`; return; }
    const loc = I18N.lang === 'es' ? I18N.locale : [];
    const when = (ts) => new Date(ts * 1000).toLocaleString(loc, { weekday: 'short', hour: '2-digit', minute: '2-digit' });
    const dur = (sec) => { const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60); return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min`; };
    const size = (mb) => (mb >= 1024 ? (mb / 1024).toFixed(1) + ' GB' : mb + ' MB');
    const rows = [];
    const b = st.backup;
    let bk, bad = false;
    if (!b) { bk = tt('stBackupNone'); bad = true; }
    else if (!b.ok) { bk = tt('stBackupFail', { when: when(b.t), msg: b.msg }); bad = true; }
    else if (st.now - b.t > 36 * 3600) { bk = tt('stBackupOld', { when: when(b.t) }); bad = true; }
    else bk = tt('stBackupOk', { when: when(b.t) });
    rows.push([tt('stBackup'), bk, bad]);
    if (st.disk) rows.push([tt('stDisk'), tt('stDiskVal', { free: size(st.disk.free), total: size(st.disk.total) }), st.disk.free < st.disk.total * 0.1]);
    if (st.mem) rows.push([tt('stMem'), tt('stMemVal', { free: st.mem.available, total: st.mem.total }), st.mem.available < 40]);
    rows.push([tt('stData'), st.dataKB >= 1024 ? (st.dataKB / 1024).toFixed(1) + ' MB' : st.dataKB + ' KB', false]);
    if (st.tempC != null) rows.push([tt('stTemp'), st.tempC + ' °C', st.tempC >= 75]);
    if (st.uptime != null) rows.push([tt('stUp'), dur(st.uptime), false]);
    rows.push([tt('stServer'), when(st.serverStarted), false]);
    if (st.version) rows.push([tt('stVersion'), st.version.replace('conjuga-', ''), false]);
    box.innerHTML = `<div class="err-head"><b>${esc(tt('status'))} ${rows.some((r) => r[2]) ? '⚠️' : '✅'}</b><button type="button" class="btn ghost small" id="srvRefresh">↻ ${esc(tt('refresh'))}</button></div>
      <dl class="srv-status">${rows.map(([k, v, warn]) => `<dt>${esc(k)}</dt><dd class="${warn ? 'warn' : ''}">${warn ? '⚠️ ' : ''}${esc(v)}</dd>`).join('')}</dl>
      <p class="srv-asof">${esc(tt('asOf', { time: new Date(st.now * 1000).toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit', second: '2-digit' }) }))}</p>`;
    box.querySelector('#srvRefresh').addEventListener('click', (e) => {
      e.currentTarget.disabled = true;
      Promise.all([renderStatus(), renderReports().catch(() => {}), renderErrors().catch(() => {})]).catch(() => {});
    });
  }

  // Von Nutzern gemeldete Vokabeln („stimmt nicht“) – zum Korrigieren der Daten
  async function renderReports() {
    const box = $('#fbLog');
    if (!box) return;
    const list = await Sync.request('admin/feedback');
    const when = (t) => new Date(t * 1000).toLocaleString(I18N.lang === 'es' ? I18N.locale : [], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    // Art der Meldung: Grammatik-Übung („les:<lektion>#<nr>“) oder Wort
    const kind = (e) => (String(e.id || '').startsWith('les:') ? `${tt('kindEx')} ${String(e.id).slice(4)}` : tt('kindWord'));
    box.innerHTML = `<div class="err-head"><b>${esc(tt('reports', { n: list.length }))}</b>${list.length ? `<span><button class="btn ghost small" id="fbCopy">${esc(tt('copyJson'))}</button> <button class="btn ghost small danger-text" id="fbClear">${esc(tt('clear'))}</button></span>` : ''}</div>
      ${list.length ? `<ul class="err-list">${list.map((e, i) => `<li><small>${esc(when(e.t))} · ${esc(e.user)} · ${esc(COURSE.ALL[e.course]?.flag || e.course || '')} · ${esc(kind(e))}</small>
        <div class="fb-word"><b>${esc(e.word)}</b> – ${esc(e.tr)}</div><div class="fb-text">💬 ${esc(e.text)}</div>
        <button class="btn ghost small" data-resolve="${i}">${esc(tt('resolve'))}</button></li>`).join('')}</ul>` : `<p class="hint">${esc(tt('noReports'))}</p>`}`;
    box.querySelectorAll('[data-resolve]').forEach((b) => b.addEventListener('click', async () => {
      const e = list[+b.dataset.resolve];
      b.disabled = true;
      try { await Sync.request('admin/feedback/resolve', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t: e.t, user: e.user, id: e.id || '' }) }); }
      catch (err) { b.disabled = false; return; }
      renderReports();
    }));
    $('#fbCopy')?.addEventListener('click', async (ev) => {
      try { await navigator.clipboard.writeText(JSON.stringify(list, null, 1)); ev.currentTarget.textContent = '✓'; alert(tt('copied')); } catch (err) { /* kein Zugriff auf die Zwischenablage */ }
    });
    $('#fbClear')?.addEventListener('click', async () => {
      if (!confirm(tt('clearReportsConfirm'))) return;
      await Sync.request('admin/feedback', { method: 'DELETE' });
      renderReports();
    });
  }

  async function renderAdmin() {
    const wrap = $('#adminWrap');
    if (!wrap || !me || !me.admin) return;
    const users = await Sync.request('admin/users');
    wrap.innerHTML = `<div class="section-title">${esc(tt('admin'))}</div><div class="card admin-card">
      <div class="invite-lang" id="inviteLang" role="group">${COURSE.ORDER.map((id) => `<button type="button" class="${id === inviteCourse ? 'on' : ''}" data-course="${id}" title="${esc(COURSE.ALL[id].name)}" aria-label="${esc(COURSE.ALL[id].name)}">${COURSE.ALL[id].flag}</button>`).join('')}</div>
      <div class="invite-row"><input class="search" id="inviteName" placeholder="${esc(tt('namePh'))}" autocapitalize="off" autocorrect="off" spellcheck="false">
        <button class="btn primary" id="inviteBtn">${esc(tt('invite'))}</button></div>
      <div id="inviteOut"></div>
      <ul class="admin-users">${users.map((u) => `<li data-user="${esc(u.user)}">${avatarHtml(u.user, u.display, null, 28)}
        <span><b>${esc(u.user)}</b>${u.admin ? ' ★' : ''}<small>${esc(tt('lastActive', { when: ago(u.last) }))} ${u.courses.map((c) => COURSE.ALL[c]?.flag || '').join('')}</small></span>
        ${u.admin ? '' : `<button class="btn ghost small" data-act="code">${esc(tt('newCode'))}</button><button class="btn ghost small danger-text" data-act="del">${esc(tt('remove'))}</button>`}</li>`).join('')}</ul>
      <div id="srvStatus"></div><div id="fbLog"></div><div id="errLog"></div></div>`;
    const showLink = (name, code) => {
      const cid = inviteCourse;
      const link = `${location.origin}${location.pathname}?course=${cid}#code=${code}`;
      $('#inviteOut').innerHTML = `<p class="hint">${esc(tt('inviteFor', { name }))}</p><p class="invite-link"><code>${esc(link)}</code></p>
        <div class="sync-actions">${navigator.share ? `<button class="btn" id="shareLink">${esc(tt('share'))}</button>` : ''}<button class="btn" id="copyLink">${esc(tt('copy'))}</button></div>`;
      $('#shareLink')?.addEventListener('click', () => navigator.share({ title: 'él ías', text: tt('inviteText'), url: link }).catch(() => {}));
      $('#copyLink').addEventListener('click', async (e) => { try { await navigator.clipboard.writeText(link); e.target.textContent = tt('copied'); } catch (err) { /* manuell kopieren */ } });
    };
    wrap.querySelector('#inviteLang').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-course]');
      if (!b) return;
      inviteCourse = b.dataset.course;
      wrap.querySelectorAll('#inviteLang button').forEach((x) => x.classList.toggle('on', x === b));
    });
    $('#inviteBtn').addEventListener('click', async () => {
      const name = $('#inviteName').value.trim().toLowerCase();
      if (!name) return;
      try {
        const r = await Sync.request('admin/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
        await renderAdmin();
        showLink(r.user, r.code);
      } catch (e) { alert(tt('loadFail', { msg: e.message })); }
    });
    renderStatus().catch(() => {});
    renderReports().catch(() => {});
    renderErrors().catch(() => {});
    wrap.querySelectorAll('.admin-users [data-act]').forEach((b) => b.addEventListener('click', async () => {
      const name = b.closest('li').dataset.user;
      if (b.dataset.act === 'code') {
        if (!confirm(tt('newCodeConfirm', { name }))) return;
        const r = await Sync.request(`admin/users/${encodeURIComponent(name)}/code`, { method: 'POST' });
        showLink(r.user, r.code);
      } else {
        if (!confirm(tt('removeConfirm', { name }))) return;
        await Sync.request(`admin/users/${encodeURIComponent(name)}`, { method: 'DELETE' });
        renderAdmin();
      }
    }));
  }

  async function refresh() {
    try {
      await Promise.all([me ? null : loadMe(), loadFriends(true)]);
      renderHead();
      renderFriends();
      if (window.Duels) window.Duels.bindStats();
      if (window.Today && window.Today.fillWeekly) window.Today.fillWeekly($('#friendsWeekly'));
      renderProfile();
      renderAdmin().catch(() => {});
    } catch (e) {
      const el = $('#friendsCard');
      if (el) el.innerHTML = `<p class="sync-err">${esc(tt('loadFail', { msg: e.message }))}</p><button class="btn small" id="friendsRetry">${esc(tt('retry'))}</button>`;
      $('#friendsRetry')?.addEventListener('click', refresh);
    }
  }

  window.Social = {
    friendsHtml, settingsHtml, renderHead,
    bindStats() { renderAppearance(); renderHead(); if (Sync.load()) refresh(); },
    refreshLine: renderFriendsLine, renderFriends,
    loadFriends, avatarHtml, me: () => me, cached: () => friends,
  };

  document.addEventListener('simple-change', () => { if (friends) renderFriends(); });

  // Beim Start und beim Zurückkehren die Zeile im Tab „Üben“ aktualisieren
  if (Sync.load()) setTimeout(renderFriendsLine, 1500);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Sync.load()) renderFriendsLine(); });
})();
