/* ChalkboardPro service worker: lets the app open and work with no signal. */
const VERSION = 'cbp-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin){
    // Your own files: try the network first (so updates arrive), fall back to the saved copy when offline.
    e.respondWith(
      fetch(r).then(res => { if (res && res.ok){ const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); } return res; })
        .catch(() => caches.match(r).then(m => m || caches.match('./index.html') || caches.match('./')))
    );
    return;
  }
  if (u.hostname === 'www.gstatic.com'){
    // Firebase sign-in/sync library: keep a copy so the app starts offline.
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res && res.ok){ const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); } return res; })));
  }
});
