import { prisma } from '@/lib/prisma'
import { verifyQuoteToken } from '@/lib/quote-token'
import { documentResponse, storeUploadedDocument } from '@/lib/documents'
import { DOCUMENT_KIND_LABELS, MAX_CLIENT_DOCUMENTS, type DocumentKind } from '@/lib/document-kinds'
import { sendPushToAdmins } from '@/lib/push'
import { sendClientDocumentAdminEmail } from '@/lib/email'

export const dynamic = 'force-dynamic'

const REFERENCE_PATTERN = /^AR-[A-Z0-9]+-[A-F0-9]+$/

async function quoteFromLink(reference: string, token: string) {
  if (!REFERENCE_PATTERN.test(reference)) return null
  const quote = await prisma.quoteRequest.findUnique({ where: { reference }, select: { id: true, reference: true, firstName: true, lastName: true, archivedAt: true } })
  return quote && verifyQuoteToken(quote.id, token) ? quote : null
}

/** Le client consulte un de ses documents ou un document que l'équipe a partagé avec lui. */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const quote = await quoteFromLink(url.searchParams.get('ref') || '', url.searchParams.get('token') || '')
  if (!quote) return new Response('Lien invalide.', { status: 403 })
  const doc = await prisma.quoteDocument
    .findFirst({ where: { id: url.searchParams.get('doc') || '', quoteId: quote.id, deletedAt: null, OR: [{ source: 'CLIENT' }, { sharedWithClient: true }] } })
    .catch(() => null)
  if (!doc) return new Response('Document introuvable.', { status: 404 })
  return documentResponse(doc, url.searchParams.get('telecharger') === '1')
}

/** Le client dépose un document (preuve de paiement, passeport, billet…) depuis son lien de suivi. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null)
  if (!form) return Response.json({ error: 'invalid' }, { status: 400 })
  const quote = await quoteFromLink(String(form.get('ref') || ''), String(form.get('token') || ''))
  if (!quote) return Response.json({ error: 'invalid' }, { status: 403 })

  // Garde-fous : nombre total par demande et rythme d'envoi
  const [total, lastHour] = await Promise.all([
    prisma.quoteDocument.count({ where: { quoteId: quote.id, source: 'CLIENT', deletedAt: null } }),
    prisma.quoteDocument.count({ where: { quoteId: quote.id, source: 'CLIENT', createdAt: { gt: new Date(Date.now() - 3_600_000) } } }),
  ]).catch(() => [0, 0])
  if (total >= MAX_CLIENT_DOCUMENTS || lastHour >= 10) return Response.json({ error: 'limit' }, { status: 429 })

  const kind = String(form.get('kind') || 'AUTRE')
  const result = await storeUploadedDocument({
    quoteId: quote.id,
    file: form.get('file'),
    kind,
    note: String(form.get('note') || '').trim() || null,
    source: 'CLIENT',
    uploadedBy: `${quote.firstName} ${quote.lastName}`.trim() || 'Client',
  })
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status })

  // Alerte à l'équipe (n'empêche jamais l'envoi)
  const label = DOCUMENT_KIND_LABELS[(kind in DOCUMENT_KIND_LABELS ? kind : 'AUTRE') as DocumentKind].fr
  await Promise.allSettled([
    sendPushToAdmins({ title: `Document reçu — ${quote.reference}`, body: `${quote.firstName} ${quote.lastName} a envoyé : ${label}.`, url: `/admin/demandes/${quote.id}#documents`, tag: `document-${result.id}` }),
    sendClientDocumentAdminEmail({ quoteId: quote.id, reference: quote.reference, clientName: `${quote.firstName} ${quote.lastName}`.trim(), kindLabel: label }),
  ])
  return Response.json({ ok: true })
}
