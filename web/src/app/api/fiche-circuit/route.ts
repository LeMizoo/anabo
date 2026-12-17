import { buildCircuitSheetPdf } from '@/lib/pdf/circuit-sheet'

export const dynamic = 'force-dynamic'

const SLUG = /^[a-z0-9-]{1,120}$/

/**
 * Fiche PDF d'un circuit, publique : /api/fiche-circuit?circuit=<slug>&lang=fr|en|it[&telecharger=1].
 * Fabriquée à la demande depuis Sanity et l'Admin : chaque nouveau circuit a sa fiche, toujours à jour.
 */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const slug = url.searchParams.get('circuit') || ''
  const lang = url.searchParams.get('lang') || 'fr'
  if (!SLUG.test(slug) || !['fr', 'en', 'it'].includes(lang)) return new Response('Lien invalide.', { status: 400 })
  try {
    const sheet = await buildCircuitSheetPdf(slug, lang)
    if (!sheet) return new Response('Circuit introuvable.', { status: 404 })
    const download = url.searchParams.get('telecharger') === '1'
    return new Response(new Uint8Array(sheet.buffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${sheet.fileName}"`,
        // Une heure de cache : prix et durées de l'Admin repris rapidement
        'Cache-Control': 'public, max-age=600, s-maxage=3600',
      },
    })
  } catch (error) {
    console.error('[fiche-circuit]', slug, error)
    return new Response('Fiche momentanément indisponible.', { status: 503 })
  }
}
