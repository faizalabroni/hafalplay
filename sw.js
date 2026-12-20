/* HafalPlay service worker
   - halaman: network-first (biar update langsung kelihatan), fallback cache saat offline
   - aset: cache-first
   - audio murottal: cache terpisah, dibatasi 400 ayat
*/
const VERSION = 'v3';
const CACHE = 'hafalplay-' + VERSION;
const AUDIO_CACHE = 'hafalplay-audio-v1';
const AUDIO_MAX = 400;
const KEEP = [CACHE, AUDIO_CACHE];

const ASSETS = [
  '/',
  '/index.html',
  '/style.css',
  '/app.js',
  '/quran-data.js',
  '/manifest.webmanifest',
  '/icon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => !KEEP.includes(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 1. audio murottal (CDN luar atau file lokal): cache dulu
  if (/\.mp3$/i.test(url.pathname)) {
    e.respondWith(
      caches.open(AUDIO_CACHE).then(c =>
        c.match(req).then(hit => hit || fetch(req).then(res => {
          if (res && (res.ok || res.type === 'opaque')) {
            c.put(req, res.clone()).then(() => c.keys()).then(keys => {
              if (keys.length > AUDIO_MAX) {
                keys.slice(0, keys.length - AUDIO_MAX).forEach(k => c.delete(k));
              }
            }).catch(() => {});
          }
          return res;
        }))
      )
    );
    return;
  }

  // 2. halaman: network-first
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put('/index.html', copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('/index.html'))
    );
    return;
  }

  // 3. aset lain: cache-first
  if (url.origin === location.origin) {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        return res;
      }))
    );
  }
});
