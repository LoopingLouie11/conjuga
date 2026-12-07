// Offline-Cache. Bei Änderungen an der App VERSION erhöhen.
// Vorab nur der gemeinsame Kern; das Sprachpaket des genutzten Kurses (und hinzugefügte Vokabelpakete)
// meldet die App per postMessage → wird dann gecacht. So lädt niemand alle vier Sprachen herunter.
const VERSION = 'conjuga-v41';
const ASSETS = [
  './',
  './index.html',
  './css/themes.css',
  './css/style.css',
  './css/practice.css',
  './css/exercises.css',
  './css/social.css',
  './css/lessons.css',
  './css/learn.css',
  './css/welcome.css',
  './css/profile.css',
  './css/extras.css',
  './css/fun.css',
  './css/simple.css',
  './js/errlog.js',
  './js/theme.js',
  './js/course.js',
  './js/i18n.js',
  './js/sync.js',
  './js/core/util.js',
  './js/core/state.js',
  './js/core/sync-glue.js',
  './js/practice.js',
  './js/settings.js',
  './js/verbs-view.js',
  './js/stats-view.js',
  './js/motiv.js',
  './js/app.js',
  './js/vocab.js',
  './js/speech.js',
  './js/exercises.js',
  './js/social.js',
  './js/heatmap.js',
  './js/groupgoal.js',
  './js/wotd.js',
  './js/riddle.js',
  './js/pet-art.js',
  './js/pet.js',
  './js/race.js',
  './js/mistakes.js',
  './js/duels.js',
  './js/badges.js',
  './js/today.js',
  './css/motivation.css',
  './js/lessons.js',
  './js/lookup.js',
  './js/reading.js',
  './js/dialogues.js',
  './js/speaking.js',
  './js/learn.js',
  './js/welcome.js',
  './js/whatsnew.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' umgeht den Browser-Cache, damit wirklich die neuen Dateien gespeichert werden
  e.waitUntil(
    caches.open(VERSION)
      .then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Stale-while-revalidate: sofort aus dem Cache, im Hintergrund aktualisieren
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // API-Anfragen (Lernstand) und persönliches Manifest nie aus dem Cache beantworten
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  if (url.pathname.endsWith('.webmanifest') && url.search) return;
  e.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: true }) ||
        (req.mode === 'navigate' ? await cache.match('./index.html') : undefined);
      const network = fetch(req, { cache: 'no-cache' })
        .then((res) => { if (res.ok) cache.put(req, res.clone()); return res; })
        .catch(() => cached);
      return cached || network;
    })
  );
});

// Von der App gemeldete Dateien (Sprachpaket des aktiven Kurses, Vokabelpakete) für offline vorhalten
self.addEventListener('message', (e) => {
  const urls = e.data && e.data.cache;
  if (!Array.isArray(urls)) return;
  e.waitUntil(caches.open(VERSION).then(async (cache) => {
    for (const u of urls) {
      if (!(await cache.match(u))) await cache.add(new Request(u, { cache: 'reload' })).catch(() => {});
    }
  }));
});
