/* Service worker de l'administration ANABO Roadtrip : notifications push et pages consultables hors ligne.
   Les pages ouvertes sont gardées sur l'appareil 7 jours au plus (80 pages) pour être relues sans connexion ;
   jamais la Comptabilité, Mon compte, les documents des clients, les PDF ni les exports.
   Tout est effacé à la déconnexion (ou si la session expire). Avec la connexion, l'Admin est toujours chargé depuis internet. */
importScripts('/sw-pages.js')

const OFFLINE_CACHE = 'anabo-admin-offline-v2'
const OFFLINE_FILES = ['/offline.html', '/app-icons/roadtrip-192.png']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(OFFLINE_CACHE).then((cache) => cache.addAll(OFFLINE_FILES)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('anabo-admin-offline-') && k !== OFFLINE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.anaboOfflinePages({
  pagesCache: 'anabo-admin-pages',
  assetsCache: 'anabo-admin-assets',
  maxAgeMs: 7 * 24 * 3600 * 1000,
  maxPages: 80,
  maxAssets: 300,
  exclude: [
    /^\/admin\/login(\/|$)/,
    /^\/admin\/comptabilite(\/|$)/,
    /^\/admin\/mon-compte(\/|$)/,
    /\/documents(\/|$)/,
    /\/pdf(\/|$)/,
    /\/export(\/|$)/,
    /\/telecharger(\/|$)/,
  ],
  loginPath: '/admin/login',
})

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { title: 'ANABO', body: event.data ? event.data.text() : '' }
  }

  const title = data.title || 'ANABO Roadtrip'
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || '',
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      tag: data.tag || undefined,
      renotify: Boolean(data.tag),
      data: { url: data.url || '/admin/dashboard' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL(event.notification.data?.url || '/admin/dashboard', self.location.origin).href

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin + '/admin') && 'focus' in client) {
          client.navigate(target)
          return client.focus()
        }
      }
      return self.clients.openWindow(target)
    }),
  )
})
