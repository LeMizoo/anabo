import createMiddleware from 'next-intl/middleware'
import { NextResponse, type NextRequest } from 'next/server'
import { defaultLocale, locales } from '@/lib/i18n'

const intlMiddleware = createMiddleware({
  locales,
  defaultLocale,
  localePrefix: 'always',
})

const CANONICAL_HOST = 'roadtrip.anabo.mg'

/*
 * Vraie erreur 404 pour une page inexistante (24/12/2026). L'écran de chargement ([locale]/loading.tsx) envoie la page
 * avant que [slug] sache si elle existe : sans ce contrôle, une adresse inconnue répondait « 200 » (avec noindex).
 * Les adresses d'un seul niveau (/fr/xxx) sont comparées aux pages publiées dans Sanity (liste gardée 5 min).
 * Si Sanity ne répond pas, rien n'est bloqué.
 */
const STATIC_PAGES = new Set(['annulation', 'chauffeur-guide', 'compte', 'cookie-preferences', 'disclaimer', 'my-way', 'payment-terms', 'politique-cookies', 'privacy-policy', 'promotions', 'terms', 'tour-ideas'])
const SLUGS_TTL = 5 * 60 * 1000
let slugCache: { at: number; slugs: Set<string> } | null = null

async function publishedSlugs(): Promise<Set<string> | null> {
  if (slugCache && Date.now() - slugCache.at < SLUGS_TTL) return slugCache.slugs
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
  if (!projectId) return null
  try {
    const query = encodeURIComponent('*[_type == "page" && defined(slug.current) && pageType != "home"]{"k": language + "/" + slug.current}.k')
    const res = await fetch(`https://${projectId}.apicdn.sanity.io/v2024-01-01/data/query/${dataset}?query=${query}`, { signal: AbortSignal.timeout(3000) })
    if (!res.ok) return slugCache?.slugs || null
    const { result } = (await res.json()) as { result?: string[] }
    if (!Array.isArray(result) || result.length === 0) return slugCache?.slugs || null
    slugCache = { at: Date.now(), slugs: new Set(result) }
    return slugCache.slugs
  } catch {
    return slugCache?.slugs || null
  }
}

/*
 * Offres masquées (Paramètres du site > Marketing, décoché) : /promotions répond un vrai 404 (28/12/2026),
 * au lieu de « 200 + noindex ». Valeur gardée 5 min ; si Sanity ne répond pas, rien n'est bloqué.
 */
let offersCache: { at: number; shown: boolean } | null = null

async function offersShown(): Promise<boolean | null> {
  if (offersCache && Date.now() - offersCache.at < SLUGS_TTL) return offersCache.shown
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
  if (!projectId) return null
  try {
    const query = encodeURIComponent('*[_type == "siteSettings"][0].showOffers')
    const res = await fetch(`https://${projectId}.apicdn.sanity.io/v2024-01-01/data/query/${dataset}?query=${query}`, { signal: AbortSignal.timeout(3000) })
    if (!res.ok) return offersCache?.shown ?? null
    const { result } = (await res.json()) as { result?: boolean | null }
    offersCache = { at: Date.now(), shown: result === true }
    return offersCache.shown
  } catch {
    return offersCache?.shown ?? null
  }
}

const notFoundPage = (request: NextRequest, locale: string) => {
  const url = request.nextUrl.clone()
  url.pathname = `/${locale}/page-introuvable-404`
  return NextResponse.rewrite(url, { status: 404 })
}

export default async function middleware(request: NextRequest) {
  // Une seule adresse officielle : https://roadtrip.anabo.mg
  // (évite les doublons http / www pour Google et force le chiffrement).
  const proto = request.headers.get('x-forwarded-proto')?.split(',')[0].trim()
  const host = (request.headers.get('x-forwarded-host') || request.headers.get('host') || '').split(':')[0].toLowerCase()
  const isLocal = host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local')

  if (!isLocal && (proto === 'http' || host === `www.${CANONICAL_HOST}`)) {
    const url = new URL(request.nextUrl.pathname + request.nextUrl.search, `https://${CANONICAL_HOST}`)
    return NextResponse.redirect(url, 301)
  }

  // L'administration et l'API ne passent pas par la gestion des langues.
  const { pathname } = request.nextUrl
  if (pathname.startsWith('/admin')) {
    // Chemin transmis à la mise en page de l'administration (contrôle d'accès par rôle).
    const requestHeaders = new Headers(request.headers)
    requestHeaders.set('x-admin-pathname', pathname)
    return NextResponse.next({ request: { headers: requestHeaders } })
  }
  if (pathname.startsWith('/api')) {
    return NextResponse.next()
  }

  // Première visite sans langue dans l'adresse ni langue mémorisée : langue selon le pays (adresse IP).
  // La recherche du pays se fait côté serveur Node (/api/geo-locale), qui redirige et mémorise la langue.
  const firstSegment = pathname.split('/')[1] || ''

  // Langue écrite en majuscules (/FR/contact) : redirection vers /fr/contact (avant : /fr/FR/contact, page introuvable).
  const lowerSegment = firstSegment.toLowerCase()
  if (lowerSegment !== firstSegment && (locales as readonly string[]).includes(lowerSegment)) {
    const url = request.nextUrl.clone()
    url.pathname = `/${lowerSegment}${pathname.slice(firstSegment.length + 1)}`
    return NextResponse.redirect(url, 308)
  }

  if (request.method === 'GET' && !(locales as readonly string[]).includes(firstSegment) && !request.cookies.has('NEXT_LOCALE')) {
    const url = request.nextUrl.clone()
    url.pathname = '/api/geo-locale'
    url.search = ''
    // Page demandée transmise par un en-tête interne (l'adresse vue par la route reste celle d'origine)
    const requestHeaders = new Headers(request.headers)
    requestHeaders.set('x-geo-to', pathname + request.nextUrl.search)
    return NextResponse.rewrite(url, { request: { headers: requestHeaders } })
  }

  // Page d'un seul niveau inconnue de Sanity : page « introuvable » avec un vrai code 404
  const single = pathname.match(/^\/(fr|en|it)\/([^/]+)\/?$/)
  if (request.method === 'GET' && single && single[2] === 'promotions') {
    if ((await offersShown()) === false) return notFoundPage(request, single[1])
  } else if (request.method === 'GET' && single && !STATIC_PAGES.has(single[2])) {
    // Adresse mal encodée (ex. /fr/%E0%A4%A) : introuvable, au lieu d'une erreur 500
    let slug: string
    try {
      slug = decodeURIComponent(single[2])
    } catch {
      return notFoundPage(request, single[1])
    }
    const slugs = await publishedSlugs()
    if (slugs && !slugs.has(`${single[1]}/${slug}`)) return notFoundPage(request, single[1])
  }

  return intlMiddleware(request)
}

export const config = {
  // Toutes les pages (y compris l'admin et l'API), sauf les fichiers statiques et internes.
  matcher: ['/((?!_next|.*\\..*).*)'],
}
