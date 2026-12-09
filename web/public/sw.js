/* Service worker du site public ANABO Roadtrip : affiche une page « hors ligne » si une page est ouverte sans connexion.
   Aucune page n'est mise en cache : le site est toujours chargé depuis internet quand la connexion est là. */
const OFFLINE_CACHE = 'anabo-offline-v1'
const OFFLINE_FILES = ['/offline.html', '/app-icons/roadtrip-192.png']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(OFFLINE_CACHE).then((cache) => cache.addAll(OFFLINE_FILES)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('anabo-offline-') && k !== OFFLINE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method === 'GET' && OFFLINE_FILES.includes(new URL(request.url).pathname)) {
    event.respondWith(caches.match(request).then((cached) => cached || fetch(request)))
    return
  }
  if (request.mode !== 'navigate') return
  event.respondWith(fetch(request).catch(() => caches.match('/offline.html')))
})
