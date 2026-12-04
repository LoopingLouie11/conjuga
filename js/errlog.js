/*
 * Fehlerberichte: sammelt window.onerror / unhandledrejection und schickt sie (angemeldet) an
 * POST /api/errors. Gleiche Fehler nur einmal, max. 10 pro Seitenaufruf, Warteschlange in
 * localStorage (max. 20) für später. Wirft selbst nie.
 */
(function () {
  'use strict';
  var QKEY = 'conjuga:errq', MAX_PAGE = 10, MAX_Q = 20;
  var seen = {}, sent = 0, flushing = false;

  function ls(fn) { try { return fn(localStorage); } catch (e) { return null; } }
  function code() {
    var c = ls(function (s) { return JSON.parse(s.getItem('conjuga:server') || 'null'); });
    return c && c.code;
  }
  function queue() {
    var q = ls(function (s) { return JSON.parse(s.getItem(QKEY) || '[]'); });
    return Array.isArray(q) ? q : [];
  }
  function saveQueue(q) { ls(function (s) { if (q.length) s.setItem(QKEY, JSON.stringify(q.slice(-MAX_Q))); else s.removeItem(QKEY); }); }

  function post(c, item) {
    return fetch('api/errors', {
      method: 'POST', cache: 'no-store', keepalive: true,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c },
      body: JSON.stringify(item),
    }).then(function (r) { if (!r.ok && r.status !== 401 && r.status < 500) return; if (!r.ok) throw new Error(r.status); });
  }

  function flush() {
    try {
      var c = code();
      if (!c || !queue().length || flushing || !window.fetch) return;
      flushing = true;
      var next = function () {
        var q = queue(), item = q[0]; // jedes Mal neu lesen: währenddessen können Einträge dazukommen
        if (!item) { flushing = false; return; }
        post(c, item).then(function () { var cur = queue(); cur.shift(); saveQueue(cur); next(); })
          .catch(function () { flushing = false; });
      };
      next();
    } catch (e) { flushing = false; }
  }

  // Rauschen, das nicht aus der App stammt, gar nicht erst melden:
  // „Script error.“ ohne Quelle/Stack (Safari verbirgt Fehler fremder Skripte: Übersetzen, Ausfüllen, Inhaltsblocker)
  // und alles aus Browser-Erweiterungen.
  var FOREIGN = /(?:-extension|safari-web-extension|webkit-masked-url):\/\/|^Unhandled rejection: No Listener:|\bdebugger eval code\b/;
  function noise(message, source, stack) {
    if (/^Script error\.?$/.test(message) && !source && !stack) return true;
    return FOREIGN.test(message) || FOREIGN.test(source || '') || FOREIGN.test(stack || '');
  }

  function report(message, source, line, col, stack) {
    try {
      message = String(message || '').slice(0, 400);
      if (noise(message, String(source || ''), String(stack || ''))) return;
      source = String(source || '').replace(location.origin, '').slice(0, 300);
      var key = message + '|' + source + '|' + line + '|' + col;
      if (seen[key] || sent >= MAX_PAGE) return;
      seen[key] = 1; sent++;
      var item = {
        message: message, source: source, line: line | 0 || null, col: col | 0 || null,
        stack: String(stack || '').slice(0, 1500), ua: navigator.userAgent.slice(0, 200),
        path: location.pathname + location.search.replace(/code=[^&]*/g, ''),
        course: ls(function (s) { return s.getItem('conjuga:course'); }) || (/[?&]course=([a-z]{2})/.exec(location.search) || [])[1] || 'es',
        version: '',
      };
      var done = function () {
        var q = queue(); q.push(item); saveQueue(q); flush();
      };
      if (window.caches && caches.keys) {
        caches.keys().then(function (k) { item.version = (k.filter(function (n) { return /^conjuga-v/.test(n); }).sort().pop() || ''); done(); }, done);
      } else done();
    } catch (e) { /* nie selbst werfen */ }
  }

  window.ErrLog = { report: function (msg) { report(msg, 'diag', 0, 0, ''); } };

  window.addEventListener('error', function (e) {
    if (!e || (!e.message && !e.error)) return; // z. B. Ressourcen-Ladefehler
    report(e.message || (e.error && e.error.message), e.filename, e.lineno, e.colno, e.error && e.error.stack);
  });
  window.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason, msg = r && r.message ? r.message : String(r);
    report('Unhandled rejection: ' + msg, '', 0, 0, r && r.stack);
  });
  window.addEventListener('load', function () { setTimeout(flush, 3000); });
})();
