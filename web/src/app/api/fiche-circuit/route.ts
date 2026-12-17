import { buildCircuitSheetPdf } from '@/lib/pdf/circuit-sheet'
import { getCurrentCustomerAccount } from '@/lib/customer-account'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { rateLimitHit, trustedClientIp } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

const SLUG = /^[a-z0-9-]{1,120}$/
const REF = /^[A-Z0-9-]{4,32}$/

/** La référence correspond-elle à une vraie demande ANABO ? (essais limités par adresse IP) */
async function validReference(raw: string, request: Request): Promise<boolean> {
  const ref = raw.trim().toUpperCase()
  if (!REF.test(ref)) return false
  const ip = trustedClientIp(request.headers) || 'inconnue'
  if ((await rateLimitHit(`fiche-ref:${ip}`, 15 * 60_000)) > 20) return false
  const quote = await prisma.quoteRequest.findUnique({ where: { reference: ref }, select: { id: true } }).catch(() => null)
  return Boolean(quote)
}

/**
 * Fiche PDF d'un circuit : /api/fiche-circuit?circuit=<slug>&lang=fr|en|it[&telecharger=1].
 * Réservée aux voyageurs qui nous ont écrit : référence d'une demande (&ref=AR-…) ou compte My Way (Google),
 * et à l'équipe Admin. Sinon, renvoi vers la page /compte/fiche (référence ou connexion Google). Fabriquée à la demande : chaque nouveau circuit a sa fiche, toujours à jour.
 */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const slug = url.searchParams.get('circuit') || ''
  const lang = url.searchParams.get('lang') || 'fr'
  if (!SLUG.test(slug) || !['fr', 'en', 'it'].includes(lang)) return new Response('Lien invalide.', { status: 400 })
  const [account, session] = await Promise.all([getCurrentCustomerAccount().catch(() => null), auth().catch(() => null)])
  const staff = session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN'
  const ref = url.searchParams.get('ref') || ''
  if (!account && !staff && !(ref && (await validReference(ref, request)))) {
    // Adresse relative : correcte derrière le proxy de l'hébergeur
    const access = `/${lang}/compte/fiche?circuit=${encodeURIComponent(slug)}${ref ? '&erreur=1' : ''}`
    return new Response(null, { status: 303, headers: { Location: access, 'Cache-Control': 'private, no-store' } })
  }
  try {
    const sheet = await buildCircuitSheetPdf(slug, lang)
    if (!sheet) return new Response('Circuit introuvable.', { status: 404 })
    const download = url.searchParams.get('telecharger') === '1'
    return new Response(new Uint8Array(sheet.buffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${sheet.fileName}"`,
        // Document réservé aux comptes My Way : jamais en cache partagé
        'Cache-Control': 'private, no-store',
        'X-Robots-Tag': 'noindex',
      },
    })
  } catch (error) {
    console.error('[fiche-circuit]', slug, error)
    return new Response('Fiche momentanément indisponible.', { status: 503 })
  }
}
