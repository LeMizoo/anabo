import { buildQuotePdf, buildReceiptPdf, buildReservationPdf, pdfFileName, type QuoteDocumentContext } from '@/lib/pdf/quote-documents'

export type PdfKind = 'devis' | 'recu' | 'reservation'
export const isPdfKind = (v: unknown): v is PdfKind => v === 'devis' || v === 'recu' || v === 'reservation'

/** Fabrique le PDF demandé et la réponse HTTP (affichage dans le navigateur, téléchargement possible). */
export async function pdfResponse(ctx: QuoteDocumentContext, kind: PdfKind, paymentId?: string | null, download = false) {
  let buffer: Buffer | null = null
  let receipt: string | undefined
  if (kind === 'devis') buffer = await buildQuotePdf(ctx)
  else if (kind === 'reservation') buffer = await buildReservationPdf(ctx)
  else if (paymentId) {
    buffer = await buildReceiptPdf(ctx, paymentId)
    receipt = ctx.payments.find((p) => p.id === paymentId)?.receiptNumber
  }
  if (!buffer) return new Response('Document introuvable.', { status: 404 })
  const name = pdfFileName(kind, ctx, receipt)
  return new Response(new Uint8Array(buffer), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${name}"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  })
}
