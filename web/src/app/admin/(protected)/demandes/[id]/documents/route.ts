import { getCurrentAdmin, isStaff } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'
import { storeUploadedDocument } from '@/lib/documents'

export const dynamic = 'force-dynamic'

/** Ajout d'un document par l'équipe (formulaire de la fiche demande). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentAdmin()
  if (!admin || !isStaff(admin.role)) return Response.json({ error: 'Non autorisé.' }, { status: 401 })
  const { id } = await params
  const quote = await prisma.quoteRequest.findUnique({ where: { id }, select: { id: true } })
  if (!quote) return Response.json({ error: 'Demande introuvable.' }, { status: 404 })
  const form = await request.formData().catch(() => null)
  if (!form) return Response.json({ error: 'Envoi invalide.' }, { status: 400 })
  const result = await storeUploadedDocument({
    quoteId: id,
    file: form.get('file'),
    kind: String(form.get('kind') || 'AUTRE'),
    note: String(form.get('note') || '').trim() || null,
    source: 'EQUIPE',
    uploadedBy: admin.name || admin.email,
    sharedWithClient: form.get('shared') === 'on',
  })
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status })
  return Response.json({ ok: true, id: result.id })
}
