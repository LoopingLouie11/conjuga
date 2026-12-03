/*
 * Synchronisierung mit dem eigenen Conjuga-Server (server/conjuga_server.py).
 * Der Zugangscode wird nur lokal gespeichert (eigener Schlüssel, nicht im Export enthalten).
 */
(function (root) {
  'use strict';
  const KEY = 'conjuga:server';
  const course = (root.COURSE && root.COURSE.id) || 'es';
  const DATA = course === 'es' ? 'data' : 'data?course=' + course;
  const t = (k, v) => (root.I18N ? root.I18N.t(k, v) : k);

  function load() {
    try {
      const cfg = JSON.parse(localStorage.getItem(KEY) || 'null');
      return cfg && cfg.code ? cfg : null;
    } catch (e) { return null; }
  }
  function store(cfg) {
    if (cfg) localStorage.setItem(KEY, JSON.stringify(cfg));
    else localStorage.removeItem(KEY);
    updateManifest();
  }

  // Angemeldet → Manifest mit Code, damit die Home-Bildschirm-App gleich angemeldet startet
  function updateManifest() {
    const link = typeof document !== 'undefined' && document.querySelector('link[rel="manifest"]');
    if (!link) return;
    const cfg = load();
    const href = cfg ? 'manifest.webmanifest?c=' + encodeURIComponent(cfg.code.replace(/-/g, '')) : 'manifest.webmanifest';
    if (link.getAttribute('href') !== href) link.setAttribute('href', href);
  }
  updateManifest();

  // Code einheitlich darstellen: ABCD-EFGH-JKLM-NPQR
  function formatCode(code) {
    const c = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    return c.match(/.{1,4}/g)?.join('-') || '';
  }

  async function api(code, path, opts = {}) {
    let res;
    try {
      res = await fetch('api/' + path, {
        ...opts,
        cache: 'no-store',
        headers: { Authorization: 'Bearer ' + code, ...(opts.headers || {}) },
      });
    } catch (e) {
      throw new Error(t('sync.err.offline'));
    }
    if (!res.ok) {
      const err = new Error(res.status === 401 ? t('sync.err.code')
        : res.status === 412 ? 'conflict'
        : t('sync.err.status', { status: res.status }));
      err.status = res.status;
      throw err;
    }
    return res;
  }

  // → { doc, etag }
  async function read(cfg) {
    const res = await api(cfg.code, DATA);
    return { doc: await res.json(), etag: res.headers.get('ETag') };
  }

  // Wirft err.status === 412, wenn ein anderes Gerät inzwischen gespeichert hat
  async function write(cfg, doc, etag) {
    await api(cfg.code, DATA, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...(etag ? { 'If-Match': etag } : {}) },
      body: JSON.stringify(doc),
    });
  }

  // Code prüfen → { code, user }
  async function login(code) {
    code = formatCode(code);
    const res = await api(code, 'me');
    const { user } = await res.json();
    return { code, user, lastSync: null, error: null };
  }

  // Anmeldung über das Server-Cookie wiederherstellen (falls der lokale Speicher leer ist) → { code, user } | null
  async function restore() {
    try {
      const res = await fetch('api/me', { cache: 'no-store' });
      if (!res.ok) return null;
      const { user, code } = await res.json();
      return code ? { code: formatCode(code), user, lastSync: null, error: null } : null;
    } catch (e) { return null; }
  }

  // Abmelden: Cookie auf dem Server löschen (offline egal)
  function logout() {
    store(null);
    return fetch('api/logout', { method: 'POST' }).catch(() => {});
  }

  // Einladungslink …/#code=XXXX-… auslesen und aus der Adresse entfernen
  function codeFromUrl() {
    const m = /(?:^#|&)code=([^&]+)/.exec(location.hash);
    if (!m) return null;
    history.replaceState(null, '', location.pathname + location.search);
    return formatCode(decodeURIComponent(m[1]));
  }

  // Beliebige API-Anfrage mit dem gespeicherten Code (Freunde, Profil, Verwaltung) → JSON
  async function request(path, opts = {}) {
    const cfg = load();
    if (!cfg) throw new Error(t('sync.err.code'));
    const res = await api(cfg.code, path, opts);
    return res.json();
  }

  root.Sync = { load, store, read, write, login, restore, logout, codeFromUrl, formatCode, request };
})(typeof self !== 'undefined' ? self : this);
