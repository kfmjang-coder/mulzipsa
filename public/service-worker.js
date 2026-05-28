const CACHE = 'mz-v0.3';
const ASSETS = [
  '/', '/index.html',
  '/css/tokens.css', '/css/base.css', '/css/components.css',
  '/js/app.js', '/js/router.js', '/js/api.js', '/js/store.js', '/js/settings.js', '/js/guestStore.js',
  '/js/components/tabbar.js', '/js/components/toast.js',
  '/js/pages/auth.js', '/js/pages/home.js', '/js/pages/inventory.js',
  '/js/pages/settings.js', '/js/pages/debug.js', '/js/pages/stats.js',
  '/js/pages/dex.js', '/js/pages/friends.js', '/js/pages/ranking.js',
  '/manifest.json',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.pathname.startsWith('/api/')) { e.respondWith(fetch(e.request)); return; }
  if (e.request.mode === 'navigate') {
    e.respondWith(caches.match('/index.html').then(r => r || fetch('/index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
