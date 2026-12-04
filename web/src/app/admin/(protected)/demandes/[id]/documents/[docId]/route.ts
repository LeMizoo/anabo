import { getCurrentAdmin, isStaff } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'
import { documentResponse } from '@/lib/documents'

export const dynamic = 'force-dynamic'

/** Consultation d'un document par l'équipe ; un document du client est alors marqué comme vu. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string; docId: string }> }) {
  const admin = await getCurrentAdmin()
  if (!admin || !isStaff(admin.role)) return new Response('Non autorisé.', { status: 401 })
  const { id, docId } = await params
  const doc = await prisma.quoteDocument.findFirst({ where: { id: docId, quoteId: id } }).catch(() => null)
  if (!doc) return new Response('Document introuvable.', { status: 404 })
  if (doc.source === 'CLIENT' && !doc.seenAt) {
    await prisma.quoteDocument.update({ where: { id: doc.id }, data: { seenAt: new Date() } }).catch(() => null)
  }
  return documentResponse(doc, new URL(request.url).searchParams.get('telecharger') === '1')
}
