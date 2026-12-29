'use server'

import { revalidatePath } from 'next/cache'
import { requireSuperAdmin } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'
import { signQuoteToken, verifyQuoteToken } from '@/lib/quote-token'
import { calendarDaysBetween } from '@/lib/cancellation'
import { formatTripDate } from '@/lib/datetime'

/**
 * Modification d'un voyage (circuit, dates, montant).
 *
 * Règles ANABO Roadtrip :
 * - seul le SUPER_ADMIN (Vonjy) peut modifier et valider ; un admin ou un chauffeur n'en a pas le droit ;
 * - avant l'acceptation du devis : modification libre (simple mise à jour du devis) ;
 * - après l'acceptation et avant le départ : uniquement en cas de force majeure ;
 * - pendant le séjour : uniquement sur accord commun entre Vonjy et le client ;
 * - le montant dû peut changer ; le client accepte la modification depuis son lien de suivi ;
 * - la première acceptation du devis reste la référence du délai d'annulation de 15 jours.
 */

export type TripModificationKind = 'AVANT_ACCEPTATION' | 'FORCE_MAJEURE' | 'PENDANT_SEJOUR'
export type TripModificationState = { error: string | null; ok?: string }

const parseDate = (value: FormDataEntryValue | null) => {
  const text = String(value || '').trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null
  const date = new Date(`${text}T00:00:00.000Z`)
  return Number.isNaN(date.getTime()) ? null : date
}

const describe = (title?: string | null, start?: Date | null, end?: Date | null) =>
  `${title || 'Voyage sur mesure'} · ${start ? formatTripDate(start) : '—'} → ${end ? formatTripDate(end) : '—'}`

/** Type de modification selon l'état du voyage (calculé, jamais choisi librement). */
export async function modificationKindFor(quote: { clientAcceptedAt: Date | null; confirmedAt: Date | null; startDate: Date | null }, now = new Date()): Promise<TripModificationKind> {
  const accepted = quote.clientAcceptedAt || quote.confirmedAt
  if (!accepted) return 'AVANT_ACCEPTATION'
  if (quote.startDate && calendarDaysBetween(quote.startDate, now) >= 0) return 'PENDANT_SEJOUR'
  return 'FORCE_MAJEURE'
}

export async function modifyTripAction(_prev: TripModificationState, formData: FormData): Promise<TripModificationState> {
  let admin
  try {
    admin = await requireSuperAdmin()
  } catch {
    return { error: 'Seul Vonjy (super-admin) peut modifier un voyage. Un admin ou un chauffeur n’en a pas le droit.' }
  }

  const quoteId = String(formData.get('quoteId') || '')
  const quote = await prisma.quoteRequest.findUnique({ where: { id: quoteId } })
  if (!quote) return { error: 'Demande introuvable.' }
  if (quote.status === 'PERDU') return { error: 'Cette demande est perdue : elle ne peut pas être modifiée.' }

  const kind = await modificationKindFor(quote)
  const reason = String(formData.get('reason') || '').trim().slice(0, 2000)
  if (reason.length < 10) return { error: 'Indiquez le motif de la modification (10 caractères minimum).' }
  if (kind === 'FORCE_MAJEURE' && formData.get('forceMajeure') !== 'on') {
    return { error: 'Après l’acceptation du devis, une modification n’est possible qu’en cas de force majeure : cochez la confirmation.' }
  }
  if (kind === 'PENDANT_SEJOUR' && formData.get('mutualAgreement') !== 'on') {
    return { error: 'Pendant le séjour, une modification n’est possible que sur accord commun avec le client : cochez la confirmation.' }
  }

  const [slugRaw, ...titleParts] = String(formData.get('circuit') || '').split('|')
  const newCircuitSlug = slugRaw ? slugRaw.slice(0, 191) : quote.circuitSlug
  const newCircuitTitle = slugRaw ? titleParts.join('|').slice(0, 191) || null : quote.circuitTitle
  const newStartDate = parseDate(formData.get('startDate')) ?? quote.startDate
  const newEndDate = parseDate(formData.get('endDate')) ?? quote.endDate
  if (newStartDate && newEndDate && newEndDate < newStartDate) return { error: 'La date de retour doit être après la date de départ.' }
  const amountText = String(formData.get('totalAmount') || '').replace(/[\s ]/g, '')
  const newTotalAmount = amountText ? Number(amountText) : quote.quoteTotalAmount
  if (amountText && (!Number.isInteger(newTotalAmount) || (newTotalAmount ?? 0) < 0)) return { error: 'Montant total invalide (nombre entier).' }

  const sameDay = (a: Date | null, b: Date | null) => (a?.getTime() ?? null) === (b?.getTime() ?? null)
  const unchanged = newCircuitSlug === quote.circuitSlug && sameDay(newStartDate, quote.startDate) && sameDay(newEndDate, quote.endDate) && newTotalAmount === quote.quoteTotalAmount
  if (unchanged) return { error: 'Aucun changement : modifiez le circuit, les dates ou le montant.' }

  // La durée retenue sert au montant calculé : elle suit les nouvelles dates, sinon le prix resterait celui de l'ancien séjour
  const datesChanged = !sameDay(newStartDate, quote.startDate) || !sameDay(newEndDate, quote.endDate)
  const newDuration = datesChanged && quote.selectedDurationDays && newStartDate && newEndDate ? calendarDaysBetween(newStartDate, newEndDate) + 1 : null

  const modification = await prisma.quoteModification.create({
    data: {
      quoteId: quote.id,
      kind,
      reason,
      previousCircuitSlug: quote.circuitSlug,
      previousCircuitTitle: quote.circuitTitle,
      previousStartDate: quote.startDate,
      previousEndDate: quote.endDate,
      previousTotalAmount: quote.quoteTotalAmount,
      newCircuitSlug,
      newCircuitTitle,
      newStartDate,
      newEndDate,
      newTotalAmount,
      currency: quote.quoteCurrency,
      createdBy: admin.email || admin.name || 'super-admin',
      // Avant acceptation : le client acceptera le devis mis à jour normalement.
      clientAcceptedAt: null,
    },
  })

  await prisma.quoteRequest.update({
    where: { id: quote.id },
    data: {
      circuitSlug: newCircuitSlug,
      circuitTitle: newCircuitTitle,
      startDate: newStartDate,
      endDate: newEndDate,
      quoteTotalAmount: newTotalAmount,
      ...(newDuration ? { selectedDurationDays: newDuration } : {}),
      // clientAcceptedAt, acceptedStartDate et acceptedEndDate ne sont jamais modifiés ici.
    },
  })

  let mailNote = ''
  if (kind !== 'AVANT_ACCEPTATION' && quote.email) {
    try {
      const { sendTripModificationEmail } = await import('@/lib/email')
      const currency = quote.quoteCurrency || 'EUR'
      const money = (value: number | null) => (value === null || value === undefined ? '—' : new Intl.NumberFormat('fr-FR').format(value) + ' ' + currency)
      await sendTripModificationEmail({
        to: quote.email,
        firstName: quote.firstName,
        reference: quote.reference,
        token: signQuoteToken(quote.id),
        locale: quote.locale,
        kind,
        reason,
        before: describe(quote.circuitTitle, quote.startDate, quote.endDate),
        after: describe(newCircuitTitle, newStartDate, newEndDate),
        amountLine: newTotalAmount !== quote.quoteTotalAmount ? `${money(quote.quoteTotalAmount)} → ${money(newTotalAmount)}` : null,
      })
      mailNote = ' Le client a reçu un e-mail pour l’accepter.'
    } catch (error) {
      console.error('[modification] E-mail client impossible :', error)
      mailNote = ' E-mail non envoyé : transmettez le lien client.'
    }
  }
  if (kind !== 'AVANT_ACCEPTATION' && !quote.email) mailNote = ' Client sans e-mail : transmettez-lui le lien client par WhatsApp.'

  revalidatePath(`/admin/demandes/${quote.id}`)
  revalidatePath('/admin/demandes')
  revalidatePath('/admin/planning')
  revalidatePath('/admin/comptabilite')
  void modification
  return {
    error: null,
    ok: kind === 'AVANT_ACCEPTATION'
      ? 'Devis mis à jour. Renvoyez-le au client si nécessaire.'
      : `Modification enregistrée, en attente d’acceptation du client.${mailNote} Pensez à mettre à jour la ventilation du montant si besoin.`,
  }
}

/** Acceptation, par le client, d'une modification proposée (depuis son lien signé). */
export async function acceptTripModificationByClient(quoteId: string, token: string, modificationId: string) {
  if (!quoteId || !token || !verifyQuoteToken(quoteId, token)) return { success: false as const, error: 'Lien invalide.' }
  const modification = await prisma.quoteModification.findUnique({ where: { id: modificationId } })
  if (!modification || modification.quoteId !== quoteId || modification.kind === 'AVANT_ACCEPTATION') {
    return { success: false as const, error: 'Modification introuvable.' }
  }
  if (!modification.clientAcceptedAt) {
    const acceptedAt = new Date()
    await prisma.quoteModification.update({ where: { id: modificationId }, data: { clientAcceptedAt: acceptedAt } })
    try {
      const quote = await prisma.quoteRequest.findUnique({ where: { id: quoteId }, select: { reference: true, firstName: true, lastName: true } })
      const { sendPushToAdmins } = await import('@/lib/push')
      await sendPushToAdmins({
        title: `Modification acceptée — ${quote?.reference}`,
        body: `${quote?.firstName} ${quote?.lastName} a accepté la modification de son voyage.`,
        url: `/admin/demandes/${quoteId}`,
        tag: `modification-${modificationId}`,
      })
    } catch (error) {
      console.error('[modification] Notification impossible :', error)
    }
  }
  revalidatePath(`/admin/demandes/${quoteId}`)
  return { success: true as const }
}
