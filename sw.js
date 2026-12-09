/* Offline cache: the whole app works without a connection once opened. Bump VERSION on each update. */
const VERSION = 'toeic-coach-v6';
const FILES = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png',
  "js/core.js",
  "js/data/categories.js",
  "js/data/guide.js",
  "js/data/irregular.js",
  "js/data/listening.js",
  "js/data/listening2.js",
  "js/data/part5.js",
  "js/data/part5b.js",
  "js/data/part6.js",
  "js/data/part6b.js",
  "js/data/part7.js",
  "js/data/part7b.js",
  "js/data/productive.js",
  "js/data/vocab.js",
  "js/data/vocab0.js",
  "js/data/vocab2.js",
  "js/gen.js",
  "js/i18n.js",
  "js/main.js",
  "js/omr.js",
  "js/session.js",
  "js/views.js",
  "js/verbs.js",
];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin === location.origin){
    // network first, bypassing the browser's HTTP cache, so a new version shows at once; cache as fallback offline
    e.respondWith(fetch(e.request.url, {cache: 'no-cache'}).then(r => { if (!r.ok) throw 0; const cp = r.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('index.html'))));
  } else if (/fonts\.(googleapis|gstatic)\.com/.test(url.host)){
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const cp = res.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); return res; })));
  }
});
