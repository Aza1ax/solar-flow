// Solar Flow — офлайн-кэш оболочки приложения. При изменении файлов увеличьте VER (и APP_VER в app.js).
const VER = 'sf-v11';
const FILES = ['./', 'index.html', 'app.js', 'mqtt.min.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VER).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))));
  self.clients.claim();
});
// сначала сеть (чтобы обновления приходили сразу), без сети — из кэша
self.addEventListener('fetch', e => {
  if (e.request.cache === 'no-store') return; // проверка обновления — не трогаем кэш
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone(); caches.open(VER).then(c => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
