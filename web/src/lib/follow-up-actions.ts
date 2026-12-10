'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireStaff } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'

const CHANNELS = ['WHATSAPP', 'EMAIL', 'TELEPHONE'] as const
const LABEL: Record<(typeof CHANNELS)[number], string> = { WHATSAPP: 'WhatsApp', EMAIL: 'e-mail', TELEPHONE: 'téléphone' }

/**
 * « J'ai relancé » : note la relance dans le journal de la demande.
 * La demande repart pour 30 jours avant la règle « sans nouvelles » ; une demande Nouveau passe en Contacté.
 */
export async function noteFollowUpAction(formData: FormData) {
  const user = await requireStaff()
  const quoteId = String(formData.get('quoteId') || '').slice(0, 30)
  const raw = String(formData.get('channel') || '')
  const channel = (CHANNELS as readonly string[]).includes(raw) ? (raw as (typeof CHANNELS)[number]) : 'WHATSAPP'
  const quote = quoteId ? await prisma.quoteRequest.findUnique({ where: { id: quoteId }, select: { id: true, status: true } }) : null
  if (!quote) redirect('/admin/a-valider?erreur=' + encodeURIComponent('Demande introuvable.'))
  const now = new Date()
  await prisma.quoteInteraction.create({
    data: {
      quoteId,
      occurredAt: now,
      channel,
      direction: 'SORTANT',
      summary: `Relance par ${LABEL[channel]} : date de départ et précisions du voyage demandées.`,
      author: user.name || user.email,
    },
  })
  await prisma.quoteRequest.update({
    where: { id: quoteId },
    data: quote.status === 'NOUVEAU' ? { status: 'CONTACTE', contactedAt: now } : { contactedAt: now },
  })
  revalidatePath('/admin/a-valider')
  revalidatePath(`/admin/demandes/${quoteId}`)
  redirect('/admin/a-valider?ok=' + encodeURIComponent('Relance notée dans le journal.') + '#av-relances')
}
