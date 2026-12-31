// FitTrack Service Worker — Offline-Support
const CACHE = 'fittrack-v691';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js',
  // Health-Welt (v639): eigener Ordner, eigene Chart.js-Fassung, gemeinsame Version
  './health/',
  './health/index.html',
  './health/karten.css',
  './health/style.css',
  './health/takt.js',
  './health/app.js',
  'https://cdn.jsdelivr.net/npm/chart.js@4.5.0/dist/chart.umd.js'
];

// Domains, die NIE gecacht werden dürfen (Auth/API — sonst stale OAuth-Antworten)
const NO_CACHE_HOSTS = [
  'accounts.google.com',
  'apis.google.com',
  'oauth2.googleapis.com',
  'www.googleapis.com',
  // Die Laufdaten-Tabelle: Der Abruf traegt einen Zugangs-Schluessel im Kopf und darf
  // NIE im Zwischenspeicher landen — weder aus Datenschutzgruenden noch, weil sonst
  // veraltete Laufdaten ausgeliefert wuerden.
  'sheets.googleapis.com',
  // Import-Anstoss der Health-Welt (Apps Script)
  'script.google.com',
  'script.googleusercontent.com',
];

// `cache: 'reload'` holt die Dateien am Browser-Zwischenspeicher vorbei — GitHub Pages erlaubt ihm
// 10 Minuten, sonst landet kurz nach einem Update die ALTE app.js im NEUEN Cache.
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k.startsWith('fittrack-') && k !== CACHE).map(k => caches.delete(k)))  // nur eigene löschen (v631)
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // Google-Auth/API immer direkt durchreichen (network-only)
  if (NO_CACHE_HOSTS.includes(url.hostname)) {
    e.respondWith(fetch(e.request).catch(() => new Response('', { status: 504 })));
    return;
  }
  // Die Versionsfrage der Einstellungen (`sw.js?neu=…`) nie speichern, sonst wächst der Cache mit jeder Frage
  if (url.pathname.endsWith('/sw.js')) return;
  // Standard cache-first für App-Assets
  e.respondWith(
    // Seitenaufruf ohne Rücksicht auf Zusätze in der Adresse (`health/?eingebettet=1`), sonst
    // bliebe die Health-Welt nach einem Update offline leer.
    caches.match(e.request, { cacheName: CACHE, ignoreSearch: e.request.mode === 'navigate' }).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(res => {
        if (res && res.status === 200 && e.request.method === 'GET') {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => cached);
    })
  );
});
