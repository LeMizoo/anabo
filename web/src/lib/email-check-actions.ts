'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireStaff } from '@/lib/admin-access'
import { answerOnPage } from '@/lib/flash'
import { prisma } from '@/lib/prisma'
import { CORRECTED_PREFIX, EMAIL_CHECK_AUTHOR, emailDomainAccepts, emailIssues } from '@/lib/email-check'
import { EMAIL_FORMAT, suggestEmail } from '@/lib/email-suggest'

/**
 * Correction de l'adresse e-mail d'un client depuis sa fiche (après un e-mail refusé, par exemple).
 * Contrôle le format et le domaine, enregistre la nouvelle adresse et note la correction au journal :
 * la demande n'est plus marquée « E-mail invalide » et les e-mails automatiques reprennent.
 */
export async function correctQuoteEmailAction(formData: FormData) {
  const user = await requireStaff()
  const quoteId = String(formData.get('quoteId') || '').slice(0, 30)
  const email = String(formData.get('email') || '').trim().toLowerCase().slice(0, 190)
  const back = (message: string, isError = false) => answerOnPage(`/admin/demandes/${quoteId}`, message, isError)

  const quote = quoteId ? await prisma.quoteRequest.findUnique({ where: { id: quoteId }, select: { id: true, email: true } }) : null
  if (!quote) redirect('/admin/demandes')
  if (!EMAIL_FORMAT.test(email)) return back('Adresse e-mail invalide : vérifiez le format (nom@domaine.com).', true)
  if (!(await emailDomainAccepts(email))) {
    const s = suggestEmail(email)
    return back(`Le domaine de ${email} ne peut pas recevoir d'e-mails.${s ? ` Vouliez-vous dire ${s} ?` : ''}`, true)
  }

  // Même adresse et aucun refus en cours : rien à enregistrer
  if (email === quote.email && !(await emailIssues([quoteId])).has(quoteId)) return back(`Adresse inchangée : ${email}.`)

  await prisma.quoteRequest.update({ where: { id: quoteId }, data: { email } })
  await prisma.quoteInteraction.create({
    data: {
      quoteId,
      occurredAt: new Date(),
      channel: 'EMAIL',
      direction: 'SORTANT',
      author: EMAIL_CHECK_AUTHOR,
      summary: `${CORRECTED_PREFIX} par ${user.name || user.email} : ${quote.email || '(aucune)'} → ${email}. Les e-mails automatiques reprennent.`,
    },
  })
  revalidatePath(`/admin/demandes/${quoteId}`)
  revalidatePath('/admin/demandes')
  revalidatePath('/admin/a-valider')
  return back(`Adresse corrigée : ${email}. Vous pouvez renvoyer le devis ou le message au client.`)
}
