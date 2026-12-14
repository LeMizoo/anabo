'use server'

import { flash } from '@/lib/flash'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireStaff } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'
import { quoteDraftFor } from '@/lib/quote-prep'
import { updateQuoteStatus } from '@/app/admin/actions'

const back = (formData: FormData, fallback: string) => {
  const r = String(formData.get('returnTo') || '')
  return r.startsWith('/admin/') && !r.startsWith('//') ? r : fallback
}

/** Enregistre le brouillon préparé par la plateforme comme texte du devis (seulement si aucun texte n'existe). */
export async function validateDraftAction(formData: FormData) {
  await requireStaff()
  const quoteId = String(formData.get('quoteId') || '')
  const quote = await prisma.quoteRequest.findUnique({ where: { id: quoteId } })
  if (!quote) throw new Error('Demande introuvable.')
  if (!quote.quoteDetails?.trim()) {
    await prisma.quoteRequest.update({ where: { id: quoteId }, data: { quoteDetails: await quoteDraftFor(quote) } })
  }
  revalidatePath(`/admin/demandes/${quoteId}`)
  revalidatePath('/admin/a-valider')
  await flash('Brouillon de devis validé')
  redirect(back(formData, `/admin/demandes/${quoteId}#devis`))
}

/**
 * « Valider et envoyer » : passe la demande en « Devis envoyé », ce qui envoie au client son lien et le devis PDF.
 * Exige un texte de devis et un montant enregistrés ; jamais déclenché sans ce clic.
 */
export async function sendQuoteAction(formData: FormData) {
  await requireStaff()
  const quoteId = String(formData.get('quoteId') || '')
  const quote = await prisma.quoteRequest.findUnique({ where: { id: quoteId }, select: { status: true, quoteDetails: true, quoteTotalAmount: true } })
  if (!quote) throw new Error('Demande introuvable.')
  if (!quote.quoteDetails?.trim() || quote.quoteTotalAmount === null) throw new Error('Validez d’abord le texte du devis et le montant.')
  if (quote.status === 'NOUVEAU' || quote.status === 'CONTACTE') await updateQuoteStatus(quoteId, 'DEVIS_ENVOYE')
  revalidatePath('/admin/a-valider')
  await flash('Devis envoyé au client')
  redirect(back(formData, `/admin/demandes/${quoteId}`))
}
