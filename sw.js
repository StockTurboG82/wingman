/* Wingman service worker — bump CACHE on every deploy */
const CACHE = 'wingman-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/core.js',
  './js/data-core.js',
  './js/data-game.js',
  './js/mod/dashboard.js',
  './js/mod/habits.js',
  './js/mod/missions.js',
  './js/mod/journal.js',
  './js/mod/goals.js',
  './js/mod/social.js',
  './js/mod/fitness.js',
  './js/mod/mind.js',
  './js/mod/style.js',
  './js/mod/finance.js',
  './js/mod/debrief.js',
  './js/mod/stats.js',
  './js/mod/settings.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-180.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(cached =>
      cached ||
      fetch(e.request).then(res => {
        if (res.ok && new URL(e.request.url).origin === location.origin) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => caches.match('./index.html'))
    )
  );
});
