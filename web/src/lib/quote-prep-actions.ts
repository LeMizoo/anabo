'use server'

import { AdminError } from '@/lib/admin-error'
import { backTo, flash, formAction } from '@/lib/flash'
import { revalidatePath } from 'next/cache'
import { requireStaff } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'
import { quoteDraftFor } from '@/lib/quote-prep'
import { resendQuoteEmail, updateQuoteStatus } from '@/app/admin/actions'

const back = (formData: FormData, fallback: string) => {
  const r = String(formData.get('returnTo') || '')
  return r.startsWith('/admin/') && !r.startsWith('//') ? r : fallback
}

/** Enregistre le brouillon préparé par la plateforme comme texte du devis (seulement si aucun texte n'existe). */
export async function validateDraftAction(formData: FormData) {
  await requireStaff()
  const quoteId = String(formData.get('quoteId') || '')
  const quote = await prisma.quoteRequest.findUnique({ where: { id: quoteId } })
  if (!quote) throw new AdminError('Demande introuvable.')
  if (!quote.quoteDetails?.trim()) {
    await prisma.quoteRequest.update({ where: { id: quoteId }, data: { quoteDetails: await quoteDraftFor(quote) } })
  }
  revalidatePath(`/admin/demandes/${quoteId}`)
  revalidatePath('/admin/a-valider')
  await flash('Brouillon de devis validé')
  return backTo(back(formData, `/admin/demandes/${quoteId}#devis`))
}

/**
 * Texte du devis : revenir au texte automatique. Avant l'envoi, le texte modifié est retiré (le texte automatique
 * se remet à jour tout seul) ; après l'envoi, il est remplacé par le texte automatique à jour.
 */
export async function restoreAutoTextAction(formData: FormData) {
  await requireStaff()
  const quoteId = String(formData.get('quoteId') || '')
  const quote = await prisma.quoteRequest.findUnique({ where: { id: quoteId } })
  if (!quote) throw new AdminError('Demande introuvable.')
  const beforeSending = quote.status === 'NOUVEAU' || quote.status === 'CONTACTE'
  await prisma.quoteRequest.update({ where: { id: quoteId }, data: { quoteDetails: beforeSending ? null : await quoteDraftFor(quote) } })
  revalidatePath(`/admin/demandes/${quoteId}`)
  await flash(beforeSending ? 'Texte automatique rétabli' : 'Texte du devis mis à jour')
  return backTo(back(formData, `/admin/demandes/${quoteId}#devis`))
}

/** « Renvoyer le devis au client » : après une correction (montant, dates, texte, adresse e-mail). Jamais sans ce clic. */
export async function resendQuoteAction(formData: FormData) {
  await requireStaff()
  const quoteId = String(formData.get('quoteId') || '')
  const { sent, error } = await resendQuoteEmail(quoteId)
  if (sent) await flash('Devis renvoyé au client')
  else await flash(error || 'Devis non renvoyé.', 'warning')
  return backTo(back(formData, `/admin/demandes/${quoteId}#devis`))
}

/**
 * « Valider et envoyer » : passe la demande en « Devis envoyé », ce qui envoie au client son lien et le devis PDF.
 * Exige un montant enregistré. Sans texte modifié par l'équipe, le texte automatique du moment est enregistré
 * (figé) : c'est celui que le client reçoit. Jamais déclenché sans ce clic.
 */
export const sendQuoteAction = formAction(async (formData: FormData) => {
  await requireStaff()
  const quoteId = String(formData.get('quoteId') || '')
  const quote = await prisma.quoteRequest.findUnique({ where: { id: quoteId } })
  if (!quote) throw new AdminError('Demande introuvable.')
  if (quote.quoteTotalAmount === null) throw new AdminError('Validez d’abord le montant du devis (rubrique 03).')
  if (!quote.quoteDetails?.trim()) {
    await prisma.quoteRequest.update({ where: { id: quoteId }, data: { quoteDetails: await quoteDraftFor(quote) } })
  }
  // Date dépassée, client sans e-mail ou envoi en échec : le dire, au lieu d'annoncer un envoi qui n'a pas eu lieu
  const beforeSending = quote.status === 'NOUVEAU' || quote.status === 'CONTACTE'
  const result = beforeSending ? await updateQuoteStatus(quoteId, 'DEVIS_ENVOYE') : null
  revalidatePath('/admin/a-valider')
  if (result?.emailSent) await flash('Devis envoyé au client')
  else await flash(result?.emailError || 'Devis non renvoyé : le statut de la demande a déjà changé.', 'warning')
  return backTo(back(formData, `/admin/demandes/${quoteId}`))
})
