'use server'

import { flash } from '@/lib/flash'
import { revalidatePath } from 'next/cache'
import { requireStaff, requireSuperAdmin } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'

function refresh(quoteId: string) {
  revalidatePath(`/admin/demandes/${quoteId}`)
  revalidatePath('/admin/demandes')
  revalidatePath('/admin/dashboard')
}

/** Rend un document de l'équipe visible (ou non) sur la page de suivi du client. */
export async function toggleDocumentShareAction(formData: FormData) {
  await requireStaff()
  const doc = await prisma.quoteDocument.findUnique({ where: { id: String(formData.get('documentId') || '') } })
  if (!doc || doc.source !== 'EQUIPE' || doc.deletedAt) return
  await prisma.quoteDocument.update({ where: { id: doc.id }, data: { sharedWithClient: !doc.sharedWithClient } })
  refresh(doc.quoteId)
  await flash('Partage du document mis à jour')
}

/** Marque tous les documents du client de cette demande comme vus. */
export async function markDocumentsSeenAction(formData: FormData) {
  await requireStaff()
  const quoteId = String(formData.get('quoteId') || '')
  if (!quoteId) return
  await prisma.quoteDocument.updateMany({ where: { quoteId, source: 'CLIENT', seenAt: null }, data: { seenAt: new Date() } })
  refresh(quoteId)
  await flash('Documents marqués comme vus')
}

/** Retire un document (super admin) : masqué partout, la ligne et le fichier sont conservés. */
export async function removeDocumentAction(formData: FormData) {
  const user = await requireSuperAdmin()
  const doc = await prisma.quoteDocument.findUnique({ where: { id: String(formData.get('documentId') || '') } })
  if (!doc || doc.deletedAt) return
  await prisma.quoteDocument.update({ where: { id: doc.id }, data: { deletedAt: new Date(), deletedBy: user.name || user.email, sharedWithClient: false, seenAt: doc.seenAt ?? new Date() } })
  refresh(doc.quoteId)
  await flash('Document retiré')
}
