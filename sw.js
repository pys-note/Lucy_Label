/* 루시라벨 서비스워커 — 네트워크 우선, 오프라인일 때만 캐시 사용 (업데이트가 바로 반영되도록) */
const CACHE = 'lucy-label-v1.3.0';
const SHELL = ['./', './index.html', './css/app.css', './css/templates.css', './css/templates2.css', './css/templates3.css', './css/templates4.css',
  './js/data.js', './js/layout.js', './js/render.js', './js/app.js', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(res => {
    if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => { }); }
    return res;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
