import { getCurrentAdmin, isStaff } from '@/lib/admin-access'
import { loadQuoteDocumentContext } from '@/lib/pdf/quote-documents'
import { isPdfKind, pdfResponse } from '@/lib/pdf/serve'

export const dynamic = 'force-dynamic'

/** PDF d'une demande pour l'équipe : devis, confirmation de réservation, reçu (?paiement=…). */
export async function GET(request: Request, { params }: { params: Promise<{ id: string; kind: string }> }) {
  const admin = await getCurrentAdmin()
  if (!admin || !isStaff(admin.role)) return new Response('Non autorisé.', { status: 401 })
  const { id, kind } = await params
  if (!isPdfKind(kind)) return new Response('Document inconnu.', { status: 404 })
  const ctx = await loadQuoteDocumentContext(id)
  if (!ctx) return new Response('Demande introuvable.', { status: 404 })
  const url = new URL(request.url)
  return pdfResponse(ctx, kind, url.searchParams.get('paiement'), url.searchParams.get('telecharger') === '1')
}
