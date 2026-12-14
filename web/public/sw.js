/* Service worker du site public ANABO Roadtrip (installé seulement si la case « Pages hors ligne » est cochée).
   Les pages consultées sont gardées sur l'appareil 30 jours au plus (60 pages) pour être relues sans connexion ;
   une page jamais vue affiche /offline.html. Avec la connexion, tout est toujours chargé depuis internet. */
importScripts('/sw-pages.js')

const OFFLINE_CACHE = 'anabo-offline-v2'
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

self.anaboOfflinePages({
  pagesCache: 'anabo-site-pages',
  assetsCache: 'anabo-site-assets',
  maxAgeMs: 30 * 24 * 3600 * 1000,
  maxPages: 60,
  maxAssets: 400,
  // Espace client, devis personnels, Admin, Studio : jamais gardés
  exclude: [/^\/api\//, /^\/(fr|en|it)\/(compte|devis)(\/|$)/, /^\/admin(\/|$)/, /^\/studio(\/|$)/],
  imageHosts: ['cdn.sanity.io'],
})
