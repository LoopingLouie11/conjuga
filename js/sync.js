/*
 * Synchronisierung über ein geheimes GitHub-Gist.
 * Der Token wird nur lokal gespeichert (eigener Schlüssel, nicht im Export enthalten).
 */
(function (root) {
  'use strict';
  const KEY = 'conjuga:sync';
  const FILE = 'conjuga-data.json';
  const API = 'https://api.github.com';

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }
  function store(cfg) {
    if (cfg) localStorage.setItem(KEY, JSON.stringify(cfg));
    else localStorage.removeItem(KEY);
  }

  async function gh(token, path, opts = {}) {
    let res;
    try {
      res = await fetch(API + path, {
        ...opts,
        cache: 'no-store',
        headers: {
          Authorization: 'Bearer ' + token,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
        },
      });
    } catch (e) {
      throw new Error('Keine Verbindung zu GitHub (offline?)');
    }
    if (!res.ok) {
      const msg = res.status === 401 ? 'Token ungültig oder abgelaufen'
        : res.status === 403 || res.status === 404 ? 'Kein Zugriff – hat der Token die Berechtigung „gist“?'
        : 'GitHub-Fehler ' + res.status;
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return res.status === 204 ? null : res.json();
  }

  async function read(cfg) {
    const g = await gh(cfg.token, '/gists/' + cfg.gistId);
    const f = g.files && g.files[FILE];
    if (!f) throw new Error('Sync-Datei im Gist nicht gefunden');
    let content = f.content;
    if (f.truncated) content = await (await fetch(f.raw_url, { cache: 'no-store' })).text();
    return JSON.parse(content || '{}');
  }

  async function write(cfg, doc) {
    await gh(cfg.token, '/gists/' + cfg.gistId, {
      method: 'PATCH',
      body: JSON.stringify({ files: { [FILE]: { content: JSON.stringify(doc) } } }),
    });
  }

  // Token prüfen, vorhandenes Sync-Gist suchen oder neu anlegen
  async function connect(token, initialDoc) {
    const user = await gh(token, '/user');
    let found = null;
    for (let page = 1; page <= 10 && !found; page++) {
      const list = await gh(token, `/gists?per_page=100&page=${page}`);
      found = list.find((g) => g.files && g.files[FILE]);
      if (list.length < 100) break;
    }
    let gistId;
    if (found) {
      gistId = found.id;
    } else {
      const g = await gh(token, '/gists', {
        method: 'POST',
        body: JSON.stringify({
          description: 'Conjuga – Lernstand (automatische Synchronisierung)',
          public: false,
          files: { [FILE]: { content: JSON.stringify(initialDoc) } },
        }),
      });
      gistId = g.id;
    }
    const cfg = { token, gistId, login: user.login, lastSync: null, error: null };
    store(cfg);
    return { cfg, existing: !!found };
  }

  root.Sync = { load, store, read, write, connect, FILE };
})(typeof self !== 'undefined' ? self : this);
