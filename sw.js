// Examenplanner service worker
// De pagina zelf (index.html) wordt "network-first" geladen: met internet krijg je
// altijd meteen de nieuwste versie, zonder internet de bewaarde kopie.
// Iconen en manifest gaan "cache-first". Verhoog CACHE_NAME als je iconen wijzigt.
const CACHE_NAME = 'examenplanner-cache-v2';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))
      ))
      .then(() => self.clients.claim())
  );
});

function isPageRequest(request){
  return request.mode === 'navigate' || request.url.endsWith('.html') || request.url.endsWith('/');
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if(request.method !== 'GET') return;

  if(isPageRequest(request)){
    // network-first
    event.respondWith(
      fetch(request).then((response) => {
        if(response && response.status === 200){
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(() =>
        caches.match(request).then((cached) => cached || caches.match('./index.html'))
      )
    );
    return;
  }

  // cache-first voor de rest
  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      if(response && response.status === 200){
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      }
      return response;
    }))
  );
});
