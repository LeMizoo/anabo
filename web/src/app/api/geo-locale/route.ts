import { NextResponse, type NextRequest } from 'next/server'
import { clientIp, countryForIp, localeFor } from '@/lib/geo-locale'

export const dynamic = 'force-dynamic'

/**
 * Première visite sans langue dans l'adresse (ex. https://roadtrip.anabo.mg/) : le middleware envoie ici.
 * Redirige vers la même page dans la langue du pays du visiteur et mémorise ce choix (cookie NEXT_LOCALE,
 * le même que celui des drapeaux : un changement de langue par le visiteur l'emporte ensuite).
 * ?verifier=1 : affiche le pays et la langue détectés pour sa propre adresse (contrôle après déploiement).
 */
export async function GET(request: NextRequest) {
  const country = countryForIp(clientIp(request.headers))
  const { locale, source } = localeFor(country, request.headers.get('accept-language'))

  if (request.nextUrl.searchParams.get('verifier') === '1') {
    // « adresses » : nombre de valeurs dans X-Forwarded-For (contrôle de la chaîne du proxy, sans afficher d'adresse)
    const adresses = (request.headers.get('x-forwarded-for') || '').split(',').filter((p) => p.trim()).length
    return NextResponse.json({ pays: country, langue: locale, source, adresses }, { headers: { 'Cache-Control': 'no-store' } })
  }

  // Chemin d'origine : interne uniquement (jamais « //autre-site »)
  const raw = request.headers.get('x-geo-to') || '/'
  const to = raw.startsWith('/') && !raw.startsWith('//') && !raw.includes('\\') ? raw : '/'
  const [pathname, search = ''] = to.split('?')
  const target = `/${locale}${pathname === '/' ? '' : pathname}${search ? `?${search}` : ''}`

  return new NextResponse(null, {
    status: 307,
    headers: {
      Location: target,
      'Set-Cookie': `NEXT_LOCALE=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`,
      'Cache-Control': 'no-store',
    },
  })
}
