/* Pages consultables hors ligne (module commun aux service workers du site public et de l'Admin).
   - Chaque page ouverte avec la connexion est gardée sur l'appareil (remplacée à chaque visite).
   - Sans connexion : la dernière version gardée est affichée, marquée sur <html data-anabo-cached-at="…">
     (le bandeau « Hors ligne » affiche alors sa date) ; une page jamais vue affiche /offline.html.
   - Pages exclues (données sensibles), durée et nombre de pages limités ; tout est effacé à la déconnexion (Admin). */

/* eslint-disable no-restricted-globals */
self.anaboOfflinePages = function anaboOfflinePages(config) {
  const {
    pagesCache, // pages HTML gardées
    assetsCache, // fichiers du site (scripts, styles, polices, images)
    maxAgeMs, // âge maximal d'une page gardée
    maxPages, // nombre maximal de pages gardées
    maxAssets, // nombre maximal de fichiers gardés
    exclude, // pages jamais gardées (expressions régulières sur le chemin)
    loginPath, // Admin : page de connexion (sa visite efface les pages gardées)
    imageHosts = [], // hôtes d'images externes à garder (réponses CORS seulement)
  } = config
  const OFFLINE_URL = '/offline.html'
  const STAMP = 'x-anabo-cached-at'
  const TITLE = 'x-anabo-title'

  const isExcluded = (url) => exclude.some((re) => re.test(url.pathname))
  const pageKey = (url) => {
    const u = new URL(url)
    u.hash = ''
    u.searchParams.delete('_rsc')
    return u.href
  }

  async function purgePages() {
    await caches.delete(pagesCache)
  }

  async function trim(cacheName, max, maxAge) {
    const cache = await caches.open(cacheName)
    const keys = await cache.keys()
    const now = Date.now()
    if (maxAge) {
      for (const req of keys) {
        const res = await cache.match(req)
        const at = Number(res && res.headers.get(STAMP))
        if (!at || now - at > maxAge) await cache.delete(req)
      }
    }
    const left = await cache.keys()
    for (let i = 0; i < left.length - max; i++) await cache.delete(left[i])
  }

  async function storePage(url, response) {
    const text = await response.text()
    // Nom de la page pour la liste « Pages disponibles sans connexion » : son titre principal (h1), sinon <title>
    const clean = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
    const h1 = text.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)
    const titleTag = text.match(/<title[^>]*>([^<]*)<\/title>/i)
    const match = [null, (h1 && clean(h1[1])) || (titleTag ? clean(titleTag[1]) : '')]
    const headers = new Headers(response.headers)
    headers.set(STAMP, String(Date.now()))
    headers.set(TITLE, encodeURIComponent((match ? match[1] : '').trim().slice(0, 160)))
    headers.delete('content-length')
    headers.delete('content-encoding')
    const cache = await caches.open(pagesCache)
    await cache.delete(url)
    await cache.put(url, new Response(text, { status: 200, statusText: 'OK', headers }))
    await trim(pagesCache, maxPages, maxAgeMs)
  }

  async function cachedPage(url) {
    const cache = await caches.open(pagesCache)
    const res = await cache.match(url)
    if (!res) return null
    const at = Number(res.headers.get(STAMP))
    if (!at || Date.now() - at > maxAgeMs) {
      await cache.delete(url)
      return null
    }
    // Repère pour le bandeau : date de la version affichée (attribut sur <html>, sans effet sur l'affichage)
    const html = (await res.text()).replace(/<html\b/i, `<html data-anabo-cached-at="${at}"`)
    const headers = new Headers(res.headers)
    return new Response(html, { status: 200, statusText: 'OK', headers })
  }

  async function offlinePage() {
    const res = await caches.match(OFFLINE_URL)
    return res || new Response('Hors ligne', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } })
  }

  async function handleNavigation(event, url) {
    const key = pageKey(url)
    try {
      const response = await fetch(event.request)
      const finalUrl = new URL(response.url || url.href)
      // Admin : arrivée sur la page de connexion (déconnexion, session expirée) → pages gardées effacées
      if (loginPath && finalUrl.pathname.startsWith(loginPath)) {
        event.waitUntil(purgePages())
        return response
      }
      const type = response.headers.get('content-type') || ''
      if (response.ok && !response.redirected && type.includes('text/html') && !isExcluded(url)) {
        event.waitUntil(storePage(key, response.clone()).catch(() => {}))
      }
      return response
    } catch (error) {
      if (!isExcluded(url)) {
        const cached = await cachedPage(key)
        if (cached) return cached
      }
      return offlinePage()
    }
  }

  async function handleAsset(event) {
    const cache = await caches.open(assetsCache)
    const cached = await cache.match(event.request)
    const isImmutable = new URL(event.request.url).pathname.startsWith('/_next/static/')
    if (cached && isImmutable) return cached
    try {
      const response = await fetch(event.request)
      const okToKeep = response.ok && (response.type === 'basic' || response.type === 'cors')
      if (okToKeep) {
        const copy = response.clone()
        const headers = new Headers(copy.headers)
        headers.set(STAMP, String(Date.now()))
        event.waitUntil(
          copy.blob()
            .then((body) => cache.put(event.request, new Response(body, { status: copy.status, statusText: copy.statusText, headers })))
            .then(() => trim(assetsCache, maxAssets, 0))
            .catch(() => {}),
        )
      }
      return response
    } catch (error) {
      if (cached) return cached
      // Fichier gardé ailleurs (ex. icône de la page « hors ligne »)
      const elsewhere = await caches.match(event.request)
      if (elsewhere) return elsewhere
      throw error
    }
  }

  function isAsset(url, request) {
    if (url.origin === self.location.origin) {
      if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/_next/image')) return true
      if (/^\/(images|sary|app-icons|fonts)\//.test(url.pathname)) return true
      return /\.(?:css|js|woff2?|png|jpe?g|webp|avif|svg|ico)$/i.test(url.pathname) && request.destination !== 'document'
    }
    return imageHosts.includes(url.hostname) && request.destination === 'image'
  }

  self.addEventListener('fetch', (event) => {
    const { request } = event
    if (request.method !== 'GET') return
    const url = new URL(request.url)
    if (url.origin === self.location.origin && url.pathname === OFFLINE_URL) {
      event.respondWith(caches.match(request).then((cached) => cached || fetch(request)))
      return
    }
    if (request.mode === 'navigate') {
      event.respondWith(handleNavigation(event, url))
      return
    }
    // Données de navigation interne de Next.js (RSC) : jamais gardées ; sans connexion, Next.js recharge
    // alors la page en entier, qui est servie depuis les pages gardées.
    if (request.headers.get('RSC') === '1' || url.searchParams.has('_rsc')) return
    if (url.pathname.startsWith('/api/')) return
    if (isAsset(url, request)) event.respondWith(handleAsset(event))
  })

  // Demandes de la page : effacer les pages gardées (déconnexion de l'Admin, refus de la case « hors ligne »)
  self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'anabo-clear-pages') event.waitUntil(Promise.all([purgePages(), caches.delete(assetsCache)]))
  })

  // Ménage au démarrage : pages trop anciennes
  self.addEventListener('activate', (event) => {
    event.waitUntil(trim(pagesCache, maxPages, maxAgeMs).catch(() => {}))
  })
}
