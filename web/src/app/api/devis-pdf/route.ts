import { prisma } from '@/lib/prisma'
import { verifyQuoteToken } from '@/lib/quote-token'
import { loadQuoteDocumentContext } from '@/lib/pdf/quote-documents'
import { isPdfKind, pdfResponse } from '@/lib/pdf/serve'
import { loadQuoteProgramme } from '@/lib/quote-programme'

export const dynamic = 'force-dynamic'

const REFERENCE_PATTERN = /^AR-[A-Z0-9]+-[A-F0-9]+$/

/**
 * PDF pour le client, avec son lien signé : devis (une fois envoyé), confirmation de réservation
 * (acompte reçu), reçus de ses paiements (jamais un paiement annulé), programme personnalisé (seulement s'il est partagé).
 */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const reference = url.searchParams.get('ref') || ''
  const token = url.searchParams.get('token') || ''
  const kind = url.searchParams.get('type')
  const paymentId = url.searchParams.get('paiement')
  if (!REFERENCE_PATTERN.test(reference) || !isPdfKind(kind)) return new Response('Lien invalide.', { status: 400 })
  const row = await prisma.quoteRequest.findUnique({ where: { reference }, select: { id: true } })
  if (!row || !verifyQuoteToken(row.id, token)) return new Response('Lien invalide.', { status: 403 })
  const ctx = await loadQuoteDocumentContext(row.id)
  if (!ctx) return new Response('Demande introuvable.', { status: 404 })
  const { quote } = ctx
  if (kind === 'devis' && !['DEVIS_ENVOYE', 'CONFIRME'].includes(quote.status)) return new Response('Devis pas encore disponible.', { status: 404 })
  if (kind === 'reservation' && !quote.depositPaidAt) return new Response('Réservation pas encore confirmée.', { status: 404 })
  if (kind === 'programme' && !(await loadQuoteProgramme(quote.id)).programme?.sharedWithClient) return new Response('Programme pas encore disponible.', { status: 404 })
  if (kind === 'recu' && !ctx.active.some((p) => p.id === paymentId)) return new Response('Reçu introuvable.', { status: 404 })
  return pdfResponse(ctx, kind, paymentId, url.searchParams.get('telecharger') === '1')
}
