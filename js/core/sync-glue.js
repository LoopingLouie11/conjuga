(function () {
  'use strict';
  // Abgleich mit dem Server (buildDoc/applyDoc/syncNow), Konto-Karte im Profil, Export/Import als Datei.
  const K = window.AppCore;
  const { $, esc, t, DAY, dayKey, dayStreak } = K;
  const { state, defaults, STORE_KEY, S, allStats, save, saveLocal } = K;
  const { I18N, Sync } = window;
  function deviceName() {
    const ua = navigator.userAgent;
    let n = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad'
      : /Macintosh/.test(ua) ? (navigator.maxTouchPoints > 1 ? 'iPad' : 'Mac')
      : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows-PC' : 'Computer';
    const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    return n + (standalone ? ' (App)' : ' (Browser)');
  }

  // Dokument für den Server bauen: anderer Geräte-Stand + eigener Stand
  function buildDoc(remote) {
    const doc = remote ? structuredClone(remote) : {};
    doc.app = 'conjuga';
    doc.version = 1;
    doc.devices = doc.devices || {};
    for (const [id, d] of Object.entries(state.others)) {
      if (!doc.devices[id] || (doc.devices[id].updated || 0) < (d.updated || 0)) doc.devices[id] = d;
    }
    doc.devices[state.deviceId] = { name: deviceName(), updated: state.statsUpdated, stats: state.stats, vocab: state.vocab || {} };
    doc.resetAt = Math.max(doc.resetAt || 0, state.resetAt);
    doc.vocabResetAt = Math.max(doc.vocabResetAt || 0, state.vocabResetAt || 0);
    for (const [id, d] of Object.entries(doc.devices)) {
      if (id !== state.deviceId && (d.updated || 0) < doc.resetAt) delete doc.devices[id];
    }
    // Kurz-Statistik für die Freundesliste (alle Geräte zusammen)
    const days = allStats().days || {};
    const goal = S().dailyGoal || 30;
    const recent = {};
    let week = 0;
    for (let i = 0; i < 14; i++) {
      const k = dayKey(Date.now() - i * DAY);
      if (days[k]) recent[k] = days[k];
      if (i < 7) week += days[k] || 0;
    }
    doc.summary = {
      today: days[dayKey()] || 0, week, goal, streak: dayStreak(days, goal),
      total: Object.values(days).reduce((a, b) => a + b, 0), days: recent,
      badges: window.Badges ? window.Badges.earnedIds() : undefined,
    };
    const rd = allStats().riddle || {};
    if (rd[dayKey()]) { const r = rd[dayKey()]; doc.summary.riddle = { d: dayKey(), ok: !!r.ok, h: r.h || 0, pts: r.pts || 0 }; }
    let rw = 0;
    for (let i = 0; i < 7; i++) rw += (rd[dayKey(Date.now() - i * DAY)] || {}).pts || 0;
    if (rw) doc.summary.riddleWeek = rw; // Punkte der letzten 7 Tage (Geheimwort, js/riddle.js)
    const rb = (allStats().race || {}).best || 0;
    if (rb) doc.summary.raceBest = rb; // Bestwert im Zeitrennen (Anzeige in der Rangliste)
    if (state.favUpdated >= (doc.favUpdated || 0)) {
      doc.favorites = state.favorites.slice();
      doc.favUpdated = state.favUpdated;
    }
    return doc;
  }

  // Fremdes Dokument (vom Server oder importierte Datei) übernehmen
  function applyDoc(doc) {
    if (!doc || typeof doc !== 'object') throw new Error(t('sync.invalidFile'));
    if ((doc.resetAt || 0) > state.resetAt) {
      state.resetAt = doc.resetAt;
      state.others = {};
      if (state.statsUpdated < doc.resetAt) state.stats = structuredClone(defaults.stats);
    }
    for (const [id, d] of Object.entries(doc.devices || {})) {
      if (id === state.deviceId || !d || !d.stats || (d.updated || 0) < state.resetAt) continue;
      if (!state.others[id] || (state.others[id].updated || 0) <= (d.updated || 0)) state.others[id] = d;
    }
    if ((doc.vocabResetAt || 0) > (state.vocabResetAt || 0)) {
      state.vocabResetAt = doc.vocabResetAt;
      const own = (state.vocab && state.vocab.items) || {};
      for (const k of Object.keys(own)) if ((own[k].t || 0) < doc.vocabResetAt) delete own[k];
    }
    if ((doc.favUpdated || 0) > state.favUpdated && Array.isArray(doc.favorites)) {
      state.favorites = doc.favorites.slice();
      state.favUpdated = doc.favUpdated;
    }
    saveLocal();
    if (window.Vocab) window.Vocab.onSync();
  }

  let syncing = false, syncAgain = false, syncTimer = null;
  function scheduleSync(delay = 8000) {
    if (!Sync.load()) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(syncNow, delay);
  }
  async function syncNow() {
    clearTimeout(syncTimer);
    const cfg = Sync.load();
    if (!cfg) return;
    if (syncing) { syncAgain = true; return; }
    syncing = true;
    renderSyncCard();
    try {
      // Hat ein anderes Gerät zwischen Lesen und Schreiben gespeichert (412), erneut zusammenführen
      for (let attempt = 1; ; attempt++) {
        const { doc: remote, etag } = await Sync.read(cfg);
        applyDoc(remote);
        const doc = buildDoc(remote);
        if (JSON.stringify(doc) === JSON.stringify(remote)) break;
        try {
          await Sync.write(cfg, doc, etag);
          break;
        } catch (e) {
          if (e.status !== 412 || attempt >= 3) throw e;
        }
      }
      cfg.lastSync = Date.now();
      cfg.error = null;
    } catch (e) {
      cfg.error = e.message;
    }
    if (Sync.load()) Sync.store(cfg); // nicht wieder anlegen, falls inzwischen abgemeldet
    syncing = false;
    refreshAfterSync();
    if (syncAgain) { syncAgain = false; syncNow(); }
  }
  function refreshAfterSync() {
    K.renderScore();
    if (!$('#view-practice').classList.contains('hidden')) K.refreshPractice();
    if (!$('#view-stats').classList.contains('hidden')) { if (!document.activeElement || !document.activeElement.closest('#view-stats input')) K.renderStats(); }
    else if (!$('#view-grammar').classList.contains('hidden')) K.refreshVerbs();
  }

  function ago(ts) {
    const s = Math.round((Date.now() - ts) / 1000);
    if (s < 60) return t('time.justNow');
    if (s < 3600) return t('time.minAgo', { n: Math.round(s / 60) });
    if (s < 86400) return t('time.hAgo', { n: Math.round(s / 3600) });
    return new Date(ts).toLocaleDateString(I18N.locale, { day: 'numeric', month: 'short', year: 'numeric' });
  }

  // Anmelden; bei anderem Konto als zuvor den lokalen Lernstand nicht mit dem neuen Konto vermischen
  async function loginWith(code, known) {
    const cfg = known || await Sync.login(code);
    if (state.account && state.account !== cfg.user) {
      if (!confirm(t('sync.switchUser', { from: state.account, to: cfg.user }))) return false;
      localStorage.setItem(STORE_KEY, JSON.stringify({ settings: state.settings, account: cfg.user }));
      Sync.store(cfg);
      location.reload();
      return true;
    }
    state.account = cfg.user;
    saveLocal();
    Sync.store(cfg);
    await syncNow();
    return true;
  }

  function renderSyncCard() {
    const el = $('#syncCard');
    if (!el) return;
    const cfg = Sync.load();
    let h = '';
    if (!cfg) {
      h = `<p>${esc(t('sync.intro'))}</p>
        <input class="search" id="tokenInput" type="text" placeholder="XXXX-XXXX-XXXX-XXXX" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false">
        <button class="btn primary block" id="syncConnect">${esc(t('sync.connect'))}</button>
        <p class="sync-err" id="syncMsg"></p>`;
    } else {
      // Nur Anzeige: Geräte > 60 Tage inaktiv (oder ohne Zeitstempel) zu einer Zeile zusammenfassen – ihre Statistik zählt weiter mit
      const all = Object.values(state.others).filter((d) => d.updated >= state.resetAt).sort((a, b) => (b.updated || 0) - (a.updated || 0));
      const cut = Date.now() - 60 * 864e5;
      const devices = all.filter((d) => (d.updated || 0) >= cut), older = all.length - devices.length;
      h = `<p class="sync-ok">${esc(t('sync.connected', { user: cfg.user || '' }))}</p>
        <p class="hint">${esc(syncing ? t('sync.syncing') : cfg.lastSync ? t('sync.lastSync', { when: ago(cfg.lastSync) }) : t('sync.never'))}</p>
        ${cfg.error && !syncing ? `<p class="sync-err">⚠︎ ${esc(cfg.error)}</p>` : ''}
        <div class="sub-title">${esc(t('sync.devices'))}</div>
        <ul class="devices"><li><b>${esc(deviceName())}</b> <span>${esc(t('sync.thisDevice'))}</span></li>${devices.map((d) => `<li>${esc(d.name || t('sync.device'))} <span>${d.updated ? ago(d.updated) : ''}</span></li>`).join('')}${older ? `<li class="muted">${esc(t('sync.olderDevices', { n: older }))}</li>` : ''}</ul>
        <div class="sync-actions">
          <button class="btn" id="syncNowBtn" ${syncing ? 'disabled' : ''}>${esc(t('sync.now'))}</button>
          <button class="btn ghost" id="syncDisconnect">${esc(t('sync.disconnect'))}</button>
        </div>
        <details class="hint"><summary>${esc(t('sync.showCode'))}</summary><p>${esc(t('sync.codeHint'))}</p><p><code>${esc(cfg.code)}</code></p></details>`;
    }
    const fileBlock = `<div class="sub-title">${esc(t('sync.asFile'))}</div>
      <div class="sync-actions">
        <button class="btn" id="exportBtn">${esc(t('sync.export'))}</button>
        <button class="btn" id="importBtn">${esc(t('sync.import'))}</button>
      </div>
      <input type="file" id="importFile" accept="application/json,.json" hidden>`;
    // einfacher Modus: Export/Import eingeklappt unter „Mehr“
    h += window.Theme && window.Theme.getSimple && window.Theme.getSimple() ? `<details class="file-more"><summary>${esc(t('sync.more'))}</summary>${fileBlock}</details>` : fileBlock;
    el.innerHTML = h;

    const on = (id, fn) => { const b = $('#' + id); if (b) b.addEventListener('click', fn); };
    on('syncConnect', async () => {
      const token = $('#tokenInput').value.trim();
      const msg = $('#syncMsg');
      if (!token) { msg.textContent = t('sync.needToken'); return; }
      $('#syncConnect').disabled = true;
      msg.textContent = t('sync.connecting');
      try {
        if (!(await loginWith(token))) { msg.textContent = ''; $('#syncConnect').disabled = false; }
      } catch (e) {
        msg.textContent = '⚠︎ ' + e.message;
        $('#syncConnect').disabled = false;
      }
    });
    on('syncNowBtn', () => syncNow());
    on('syncDisconnect', () => {
      if (!confirm(t('sync.disconnectConfirm'))) return;
      Sync.logout();
      renderSyncCard();
    });
    on('exportBtn', exportData);
    on('importBtn', () => $('#importFile').click());
    const f = $('#importFile');
    if (f) f.addEventListener('change', async () => {
      const file = f.files[0];
      if (!file) return;
      try {
        applyDoc(JSON.parse(await file.text()));
        save();
        K.renderStats();
        alert(t('sync.importOk'));
      } catch (e) {
        alert(t('sync.importFail', { msg: e.message }));
      }
    });
  }

  async function exportData() {
    const doc = buildDoc(null);
    const name = `${t('sync.fileName')}-${new Date().toISOString().slice(0, 10)}.json`;
    const blob = new Blob([JSON.stringify(doc, null, 1)], { type: 'application/json' });
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: t('sync.shareTitle') }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  // Beim Öffnen/Zurückkehren abgleichen, beim Verlassen sofort sichern
  document.addEventListener('visibilitychange', () => {
    if (!Sync.load()) return;
    if (document.visibilityState === 'visible') syncNow();
    else if (syncTimer) syncNow();
  });

  Object.assign(K, { scheduleSync, syncNow, loginWith, renderSyncCard, syncPending: () => !!syncTimer });
})();
