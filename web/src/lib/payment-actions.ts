'use server'

import { revalidatePath } from 'next/cache'
import { requireStaff, requireSuperAdmin } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'
import { depositAmount, formatAmount, getPaymentSettings } from '@/lib/payment-settings'
import { signQuoteToken } from '@/lib/quote-token'
import { sendPaymentReceivedEmail, type MailAttachment } from '@/lib/email'
import { buildReceiptPdf, buildReservationPdf, loadQuoteDocumentContext, pdfFileName } from '@/lib/pdf/quote-documents'
import { PAYMENT_KINDS, legacyDepositAmount, type PaymentKind } from '@/lib/payments'

export type PaymentState = { error: string | null; ok?: string }

const MIGRATION_HINT = 'exécutez d’abord le script 0021_quote_payments_phpmyadmin.sql.'
const CURRENCIES = ['EUR', 'MGA', 'USD']

function amountOf(formData: FormData, name: string) {
  const raw = String(formData.get(name) || '').replace(/[\s  ]/g, '').replace(',', '.')
  if (!raw) return null
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 && n <= 1_000_000_000 ? Math.round(n) : Number.NaN
}

function revalidateQuote(quoteId: string) {
  revalidatePath(`/admin/demandes/${quoteId}`)
  revalidatePath('/admin/demandes')
  revalidatePath('/admin/dashboard')
  revalidatePath('/admin/comptabilite')
  revalidatePath('/admin/planning')
}

/** Prochain numéro de reçu de l'année : RC-2026-0001, RC-2026-0002… */
async function nextReceiptNumber(year: number) {
  const prefix = `RC-${year}-`
  const last = await prisma.quotePayment.findFirst({ where: { receiptNumber: { startsWith: prefix } }, orderBy: { receiptNumber: 'desc' }, select: { receiptNumber: true } })
  const n = last ? Number(last.receiptNumber.slice(prefix.length)) || 0 : 0
  return `${prefix}${String(n + 1).padStart(4, '0')}`
}

/**
 * Enregistre un paiement (équipe). Coche automatiquement « Acompte reçu » puis « Solde reçu »
 * quand les montants sont atteints, et envoie le reçu PDF au client si demandé.
 */
export async function addQuotePaymentAction(_prev: PaymentState, formData: FormData): Promise<PaymentState> {
  let user
  try {
    user = await requireStaff()
  } catch {
    return { error: 'Action réservée à l’équipe d’administration.' }
  }
  const quoteId = String(formData.get('quoteId') || '')
  const kind = String(formData.get('kind') || '') as PaymentKind
  const amount = amountOf(formData, 'amount')
  const receivedAmount = amountOf(formData, 'receivedAmount')
  const receivedCurrency = String(formData.get('receivedCurrency') || 'MGA').toUpperCase()
  const reference = String(formData.get('reference') || '').trim().slice(0, 120) || null
  const note = String(formData.get('note') || '').trim().slice(0, 500) || null
  const paidRaw = String(formData.get('paidAt') || '')
  const sendEmail = formData.get('sendEmail') === 'on'

  if (!quoteId) return { error: 'Demande introuvable.' }
  if (!PAYMENT_KINDS.includes(kind)) return { error: 'Nature du paiement invalide.' }
  if (amount === null || Number.isNaN(amount)) return { error: 'Montant invalide : chiffres uniquement.' }
  if (Number.isNaN(receivedAmount)) return { error: 'Montant encaissé invalide.' }
  if (receivedAmount !== null && !CURRENCIES.includes(receivedCurrency)) return { error: 'Devise encaissée invalide.' }
  const paidAt = /^\d{4}-\d{2}-\d{2}$/.test(paidRaw) ? new Date(`${paidRaw}T12:00:00+03:00`) : new Date()
  if (Number.isNaN(paidAt.getTime()) || paidAt.getTime() > Date.now() + 86_400_000) return { error: 'Date de paiement invalide (pas dans le futur).' }

  const quote = await prisma.quoteRequest.findUnique({
    where: { id: quoteId },
    select: { id: true, status: true, reference: true, email: true, firstName: true, locale: true, quoteTotalAmount: true, quoteCurrency: true, depositPaidAt: true, balancePaidAt: true },
  })
  if (!quote) return { error: 'Demande introuvable.' }
  const currency = (quote.quoteCurrency || 'EUR').toUpperCase()
  const author = user.name || user.email

  let paymentId = ''
  let receiptNumber = ''
  try {
    for (let attempt = 0; attempt < 4 && !paymentId; attempt++) {
      try {
        receiptNumber = await nextReceiptNumber(new Date().getFullYear())
        const created = await prisma.quotePayment.create({
          data: {
            quoteId, receiptNumber, kind, amount, currency, paidAt, reference, note, createdBy: author,
            receivedAmount: receivedAmount ?? null,
            receivedCurrency: receivedAmount !== null && receivedCurrency !== currency ? receivedCurrency : null,
          },
          select: { id: true },
        })
        paymentId = created.id
      } catch (error) {
        // Numéro déjà pris par un enregistrement simultané : on recommence
        if ((error as { code?: string }).code !== 'P2002') throw error
      }
    }
  } catch (error) {
    console.error('[paiement] Enregistrement impossible :', error)
    return { error: `Enregistrement impossible : ${MIGRATION_HINT}` }
  }
  if (!paymentId) return { error: 'Numéro de reçu indisponible, réessayez.' }

  // Synchronisation avec les cases existantes (comptabilité, alertes, planning)
  const settings = await getPaymentSettings()
  const allPayments = await prisma.quotePayment.findMany({ where: { quoteId }, select: { amount: true, kind: true, currency: true, paidAt: true, cancelledAt: true } })
  const payments = allPayments.filter((p) => !p.cancelledAt && p.currency === currency)
  const deposit = depositAmount(quote.quoteTotalAmount, settings.depositPercent)
  const paid = payments.reduce((s, p) => s + p.amount, 0) + legacyDepositAmount(quote, allPayments, deposit)
  const total = quote.quoteTotalAmount
  // Sans montant de devis, un paiement noté « Acompte » suffit à confirmer la réservation
  const bookedNow = !quote.depositPaidAt && (deposit !== null ? paid >= deposit : kind === 'ACOMPTE')
  const settledNow = !quote.balancePaidAt && typeof total === 'number' && total > 0 && paid >= total
  if (bookedNow || settledNow) {
    await prisma.quoteRequest.update({
      where: { id: quoteId },
      data: { ...(bookedNow ? { depositPaidAt: paidAt } : {}), ...(settledNow ? { balancePaidAt: paidAt } : {}) },
    })
  }

  let mailNote = ''
  if (sendEmail && quote.email) {
    try {
      const ctx = await loadQuoteDocumentContext(quoteId)
      if (!ctx) throw new Error('contexte introuvable')
      const attachments: MailAttachment[] = []
      const receipt = await buildReceiptPdf(ctx, paymentId)
      if (receipt) attachments.push({ filename: pdfFileName('recu', ctx, receiptNumber), content: receipt })
      if (bookedNow) attachments.push({ filename: pdfFileName('reservation', ctx), content: await buildReservationPdf(ctx) })
      const intlLocale = quote.locale === 'en' ? 'en-GB' : quote.locale === 'it' ? 'it-IT' : 'fr-FR'
      await sendPaymentReceivedEmail({
        to: quote.email,
        firstName: quote.firstName,
        reference: quote.reference,
        locale: quote.locale,
        token: signQuoteToken(quoteId),
        amountText: formatAmount(amount, currency, intlLocale),
        receiptNumber,
        remainingText: typeof total === 'number' && total > paid ? formatAmount(total - paid, currency, intlLocale) : null,
        bookedNow,
        attachments,
      })
      mailNote = ' Reçu envoyé au client par e-mail.'
    } catch (error) {
      console.error('[paiement] E-mail du reçu impossible :', error)
      mailNote = ' E-mail non envoyé : téléchargez le reçu et transmettez-le au client.'
    }
  } else if (sendEmail && !quote.email) {
    mailNote = ' Client sans e-mail : téléchargez le reçu et envoyez-le par WhatsApp.'
  }

  revalidateQuote(quoteId)
  const flags = [bookedNow ? '« Acompte reçu » coché' : '', settledNow ? '« Solde reçu » coché' : ''].filter(Boolean).join(', ')
  // Payé sans avoir cliqué sur « Confirmer » : sans le statut Confirmé, le voyage manque au planning et à la comptabilité
  const statusNote = (quote.depositPaidAt || bookedNow || settledNow) && quote.status !== 'CONFIRME' ? ' À faire : passez la demande en « Confirmé » pour la voir au planning et en comptabilité.' : ''
  return { error: null, ok: `Paiement enregistré (reçu ${receiptNumber}).${flags ? ` ${flags}.` : ''}${mailNote}${statusNote}` }
}

/** Annule un paiement saisi par erreur (super admin) : il reste dans l'historique avec la mention « annulé ». */
export async function cancelQuotePaymentAction(_prev: PaymentState, formData: FormData): Promise<PaymentState> {
  let user
  try {
    user = await requireSuperAdmin()
  } catch {
    return { error: 'Seul le super admin peut annuler un paiement.' }
  }
  const paymentId = String(formData.get('paymentId') || '')
  const reason = String(formData.get('reason') || '').trim().slice(0, 191)
  if (!paymentId) return { error: 'Paiement introuvable.' }
  if (reason.length < 3) return { error: 'Indiquez le motif de l’annulation.' }
  const payment = await prisma.quotePayment.findUnique({ where: { id: paymentId } }).catch(() => null)
  if (!payment) return { error: 'Paiement introuvable.' }
  if (payment.cancelledAt) return { error: 'Ce paiement est déjà annulé.' }
  await prisma.quotePayment.update({ where: { id: paymentId }, data: { cancelledAt: new Date(), cancelledBy: user.name || user.email, cancelReason: reason } })

  // Les cases ne sont jamais décochées automatiquement : on prévient si elles ne correspondent plus.
  const quote = await prisma.quoteRequest.findUnique({ where: { id: payment.quoteId }, select: { quoteTotalAmount: true, depositPaidAt: true, balancePaidAt: true } })
  const settings = await getPaymentSettings()
  const allPayments = await prisma.quotePayment.findMany({ where: { quoteId: payment.quoteId }, select: { amount: true, kind: true, currency: true, paidAt: true, cancelledAt: true } })
  const rest = allPayments.filter((p) => !p.cancelledAt && p.currency === payment.currency)
  const deposit = depositAmount(quote?.quoteTotalAmount, settings.depositPercent)
  const paid = rest.reduce((s, p) => s + p.amount, 0) + (quote ? legacyDepositAmount(quote, allPayments, deposit) : 0)
  const warnings: string[] = []
  if (quote?.depositPaidAt && deposit !== null && paid < deposit) warnings.push('« Acompte reçu »')
  if (quote?.balancePaidAt && typeof quote.quoteTotalAmount === 'number' && paid < quote.quoteTotalAmount) warnings.push('« Solde reçu »')
  revalidateQuote(payment.quoteId)
  return {
    error: null,
    ok: `Paiement ${payment.receiptNumber} annulé.${warnings.length ? ` Vérifiez ${warnings.join(' et ')} : les paiements restants ne couvrent plus ce montant.` : ''}`,
  }
}
