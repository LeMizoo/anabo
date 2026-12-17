import { buildCircuitSheetPdf } from '@/lib/pdf/circuit-sheet'
import { getCurrentCustomerAccount } from '@/lib/customer-account'
import { auth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

const SLUG = /^[a-z0-9-]{1,120}$/

/**
 * Fiche PDF d'un circuit : /api/fiche-circuit?circuit=<slug>&lang=fr|en|it[&telecharger=1].
 * Réservée aux clients connectés à My Way (et à l'équipe Admin) ; sinon, renvoi vers la connexion Google
 * puis retour sur la page du circuit. Fabriquée à la demande : chaque nouveau circuit a sa fiche, toujours à jour.
 */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const slug = url.searchParams.get('circuit') || ''
  const lang = url.searchParams.get('lang') || 'fr'
  if (!SLUG.test(slug) || !['fr', 'en', 'it'].includes(lang)) return new Response('Lien invalide.', { status: 400 })
  const [account, session] = await Promise.all([getCurrentCustomerAccount().catch(() => null), auth().catch(() => null)])
  const staff = session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN'
  if (!account && !staff) {
    const back = `/${lang}/${slug}#fiche`
    // Adresse relative : correcte derrière le proxy de l'hébergeur
    return new Response(null, { status: 303, headers: { Location: `/${lang}/compte/connexion?returnTo=${encodeURIComponent(back)}`, 'Cache-Control': 'private, no-store' } })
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
