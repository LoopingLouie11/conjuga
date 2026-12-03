/*
 * Freunde, Profil und Verwaltung (nur mit Anmeldung am Conjuga-Server).
 * - Rangliste der Woche über alle Kurse, „heute geübt“-Zeile im Tab „Üben“
 * - Profil: Anzeigename, Profilbild (wird im Browser auf 160×160 JPEG verkleinert), Rangliste ein/aus
 * - Admin: Freunde einladen (Link teilen), neuen Code erzeugen, Zugang entfernen
 * Hängt sich über App (js/app.js) in den Tab „Statistik“ ein.
 */
(function () {
  'use strict';
  const A = window.App, COURSE = window.COURSE, Sync = window.Sync;
  const { esc, $ } = A;
  const STR = {
    de: {
      friends: 'Freunde', week: 'Woche', today: 'heute', you: 'du', noFriends: 'Noch keine anderen Nutzer – lade Freunde ein!',
      profile: 'Profil', displayName: 'Anzeigename', inRanking: 'In der Rangliste zeigen', photo: 'Foto ändern', removePhoto: 'Foto entfernen',
      admin: 'Freunde einladen', namePh: 'name (a–z, 0–9)', invite: 'Einladen', inviteFor: 'Einladungslink für {name}:',
      share: 'Teilen', copy: 'Kopieren', copied: 'Kopiert ✓', newCode: 'Neuer Code', remove: 'Entfernen',
      removeConfirm: 'Zugang für „{name}“ entfernen? Der Lernstand bleibt auf dem Server.',
      newCodeConfirm: 'Neuen Code für „{name}“ erzeugen? Der alte Link funktioniert dann nicht mehr.',
      never: 'noch nie', lastActive: 'zuletzt {when}', loadFail: 'Konnte nicht geladen werden: {msg}', todayLine: 'heute',
      inviteText: 'Lern mit mir Sprachen mit Conjuga:',
    },
    en: {
      friends: 'Friends', week: 'Week', today: 'today', you: 'you', noFriends: 'No other users yet – invite your friends!',
      profile: 'Profile', displayName: 'Display name', inRanking: 'Show me in the ranking', photo: 'Change photo', removePhoto: 'Remove photo',
      admin: 'Invite friends', namePh: 'name (a–z, 0–9)', invite: 'Invite', inviteFor: 'Invite link for {name}:',
      share: 'Share', copy: 'Copy', copied: 'Copied ✓', newCode: 'New code', remove: 'Remove',
      removeConfirm: 'Remove access for “{name}”? Their progress stays on the server.',
      newCodeConfirm: 'Create a new code for “{name}”? The old link will stop working.',
      never: 'never', lastActive: 'last {when}', loadFail: 'Could not load: {msg}', todayLine: 'today',
      inviteText: 'Learn languages with me on Conjuga:',
    },
  };
  const tt = (k, v) => {
    let s = (STR[I18N.lang] || STR.en)[k] || STR.en[k] || k;
    if (v) s = s.replace(/\{(\w+)\}/g, (m, x) => (x in v ? String(v[x]) : m));
    return s;
  };

  let me = null;        // { user, admin, profile }
  let friends = null;   // Antwort von /api/friends
  let lastFriendsLoad = 0;

  // ——— Hilfen ———
  function avatarHtml(user, display, avatar, size = 36) {
    if (avatar) return `<img class="avatar" style="width:${size}px;height:${size}px" src="api/avatar/${encodeURIComponent(user)}?v=${avatar}" alt="">`;
    let h = 0;
    for (const c of user) h = (h * 31 + c.charCodeAt(0)) % 360;
    const init = (display || user).trim().slice(0, 1).toUpperCase();
    return `<span class="avatar initials" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.45)}px;background:hsl(${h} 55% 55%)">${esc(init)}</span>`;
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
      const active = (list || []).filter((f) => !f.me).map((f) => ({ f, n: figures(f.courses).today })).filter((x) => x.n > 0)
        .sort((a, b) => b.n - a.n).slice(0, 3);
      if (!active.length) { el.classList.add('hidden'); return; }
      el.innerHTML = '👥 ' + active.map(({ f, n }) => `${avatarHtml(f.user, f.display, f.avatar, 20)}<b>${esc(f.display)}</b> ${n}`).join(' · ') + ` <span>${esc(tt('todayLine'))}</span>`;
      el.classList.remove('hidden');
    } catch (e) { el.classList.add('hidden'); }
  }
  $('#friendsLine')?.addEventListener('click', () => document.querySelector('.tabbar [data-tab="stats"]').click());

  // ——— Tab Statistik ———
  function statsHtml() {
    if (!Sync.load()) { me = null; friends = null; return ''; }
    return `<div class="section-title">${esc(tt('friends'))}</div><div class="card friends-card" id="friendsCard"><p class="hint">…</p></div>
      ${window.Duels ? window.Duels.statsHtml() : ''}
      <div class="section-title">${esc(tt('profile'))}</div><div class="card profile-card" id="profileCard"></div>
      <div id="adminWrap"></div>`;
  }

  // Abzeichen der Freunde (Vereinigung über alle Kurse): Anzahl + die wichtigsten
  function badgeLine(f) {
    if (!window.Badges) return '';
    const ids = Array.from(new Set(Object.values(f.courses || {}).flatMap((s) => s.badges || [])));
    return ids.length ? ` · 🏅${ids.length} ${window.Badges.topEmojis(ids, 3)}` : '';
  }

  function renderFriends() {
    const el = $('#friendsCard');
    if (!el || !friends) return;
    // alle Nutzer, auch ohne Aktivität; sortiert nach Woche, Serie, Name
    const rows = friends.map((f) => ({ f, ...figures(f.courses) }))
      .sort((a, b) => b.week - a.week || b.streak - a.streak || a.f.display.localeCompare(b.f.display));
    if (rows.length <= 1) { el.innerHTML = `<p class="hint">${esc(tt('noFriends'))}</p>`; return; }
    el.innerHTML = `<table class="ranking"><tr><th></th><th></th><th>${esc(tt('week'))}</th><th>${esc(tt('today'))}</th><th>🔥</th>${window.Duels ? '<th></th>' : ''}</tr>` +
      rows.map((r, i) => `<tr class="${r.f.me ? 'me' : ''}"><td class="rank">${i + 1}</td>
        <td class="who">${avatarHtml(r.f.user, r.f.display, r.f.avatar)}<span><b>${esc(r.f.display)}</b>${r.f.me ? ` <i>(${esc(tt('you'))})</i>` : ''}<small>${r.flags}${badgeLine(r.f)}</small></span></td>
        <td class="num">${r.week}</td><td class="num">${r.today}</td><td class="num">${r.streak}</td>${window.Duels ? `<td class="duel-cell">${r.f.me ? '' : `<button class="duel-btn" data-duel="${esc(r.f.user)}" title="${esc(window.Duels.label())}" aria-label="${esc(window.Duels.label())}">⚔️</button>`}</td>` : ''}</tr>`).join('') + '</table>';
    el.querySelectorAll('[data-duel]').forEach((b) => b.addEventListener('click', () => window.Duels.challenge(b.dataset.duel)));
  }

  function renderProfile() {
    const el = $('#profileCard');
    if (!el || !me) return;
    const p = me.profile;
    el.innerHTML = `<div class="profile-row">
        <button class="avatar-btn" id="avatarBtn" aria-label="${esc(tt('photo'))}">${avatarHtml(me.user, p.display, p.avatar, 64)}<span class="cam">📷</span></button>
        <div class="profile-fields">
          <label>${esc(tt('displayName'))}<input class="search" id="displayName" maxlength="40" value="${esc(p.display)}"></label>
        </div></div>
      ${p.avatar ? `<button class="btn ghost small" id="avatarRemove">${esc(tt('removePhoto'))}</button>` : ''}
      <input type="file" id="avatarFile" accept="image/*" hidden>${window.Badges ? window.Badges.html() : ''}`;
    const saveProfile = async (changes) => {
      me.profile = await Sync.request('profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(changes) });
      friends = null;
      refresh();
    };
    $('#displayName').addEventListener('change', (e) => saveProfile({ display: e.target.value }));
    $('#avatarBtn').addEventListener('click', () => $('#avatarFile').click());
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
        ${u.admin ? '' : `<button class="btn ghost small" data-act="code">${esc(tt('newCode'))}</button><button class="btn ghost small danger-text" data-act="del">${esc(tt('remove'))}</button>`}</li>`).join('')}</ul></div>`;
    const showLink = (name, code) => {
      const cid = inviteCourse;
      const link = `${location.origin}${location.pathname}?course=${cid}#code=${code}`;
      $('#inviteOut').innerHTML = `<p class="hint">${esc(tt('inviteFor', { name }))}</p><p class="invite-link"><code>${esc(link)}</code></p>
        <div class="sync-actions">${navigator.share ? `<button class="btn" id="shareLink">${esc(tt('share'))}</button>` : ''}<button class="btn" id="copyLink">${esc(tt('copy'))}</button></div>`;
      $('#shareLink')?.addEventListener('click', () => navigator.share({ title: 'Conjuga', text: tt('inviteText'), url: link }).catch(() => {}));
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
      renderFriends();
      if (window.Duels) window.Duels.bindStats();
      renderProfile();
      renderAdmin().catch(() => {});
    } catch (e) {
      const el = $('#friendsCard');
      if (el) el.innerHTML = `<p class="sync-err">${esc(tt('loadFail', { msg: e.message }))}</p>`;
    }
  }

  window.Social = {
    statsHtml,
    bindStats() { if (Sync.load()) refresh(); },
    refreshLine: renderFriendsLine,
    loadFriends, avatarHtml,
  };

  // Beim Start und beim Zurückkehren die Zeile im Tab „Üben“ aktualisieren
  if (Sync.load()) setTimeout(renderFriendsLine, 1500);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Sync.load()) renderFriendsLine(); });
})();
