import type { Prisma } from '@/generated/prisma/client'
import { prisma } from '@/lib/prisma'
import { NOT_ARCHIVED } from '@/lib/quote-archive'
import { sendFollowUpEmail, sendThankYouEmail } from '@/lib/email'
import { isTripFinished, tripLastDay } from '@/lib/trip-status'
import { EMAIL_CHECK_AUTHOR, emailIssues } from '@/lib/email-check'

/**
 * Règle « date de départ dépassée » :
 * une demande Nouveau, Contacté ou Devis envoyé dont la date de départ est passée
 * (le lendemain du départ, heure de Madagascar) sans confirmation du client
 * est classée « Perdu » automatiquement. Aucun e-mail n'est envoyé au client.
 * Une note est ajoutée à l'historique des échanges de la demande.
 *
 * Jamais appliquée à un client qui a payé, même une partie de l'acompte : la demande reste à confirmer par l'équipe.
 *
 * Pour la relancer : changer d'abord les dates du voyage dans la fiche, puis le statut.
 *
 * Règle « sans nouvelles » : une demande Nouveau ou Contacté sans date de départ ni montant
 * est « à relancer » après 7 jours sans signe de vie (création, échange noté au journal, modification de la fiche) :
 * un e-mail de relance part alors automatiquement, une seule fois (ce qui manque, dans la langue du client).
 * Sans nouvelles après 30 jours, elle est classée « Perdu » automatiquement, avec une note.
 *
 * Voyage terminé (statut « Terminé », le lendemain du retour) : une lettre de remerciement part automatiquement,
 * une seule fois, dans la langue du client, et c'est noté au journal. Seulement pour les voyages terminés
 * depuis moins de THANKS_WINDOW_DAYS jours (pas d'e-mail pour les anciens voyages à la mise en ligne).
 */

export const EXPIRY_AUTHOR = 'Règle automatique'
const OPEN_STATUSES = ['NOUVEAU', 'CONTACTE', 'DEVIS_ENVOYE'] as const

/** Aujourd'hui à Madagascar, au format des dates de voyage (minuit UTC). */
export function madagascarToday(now = new Date()) {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Indian/Antananarivo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  return new Date(`${ymd}T00:00:00.000Z`)
}

/** true si la date de départ est déjà passée (avant aujourd'hui, heure de Madagascar). */
export function isDeparturePast(startDate: Date | null | undefined, now = new Date()) {
  return !!startDate && startDate.getTime() < madagascarToday(now).getTime()
}

export function expiredQuoteWhere(now = new Date()): Prisma.QuoteRequestWhereInput {
  return { ...NOT_ARCHIVED, status: { in: [...OPEN_STATUSES] }, startDate: { lt: madagascarToday(now) }, depositPaidAt: null, balancePaidAt: null }
}

/** Demandes ayant au moins un paiement enregistré et non annulé (même inférieur à l'acompte). */
async function quotesWithPayment(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set()
  const rows = await prisma.quotePayment.findMany({ where: { quoteId: { in: ids }, cancelledAt: null }, select: { quoteId: true }, distinct: ['quoteId'] })
  return new Set(rows.map((r) => r.quoteId))
}

const fmt = (d: Date) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric' }).format(d)

const DAY = 86_400_000
const fmtMg = (d: Date) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Indian/Antananarivo', day: '2-digit', month: '2-digit', year: 'numeric' }).format(d)
export const STALE_FOLLOW_UP_DAYS = 7
export const STALE_LOST_DAYS = 30
const AUTO_FOLLOW_UP_PREFIX = 'Relance automatique'
export const THANKS_PREFIX = 'Lettre de remerciement'
export const THANKS_WINDOW_DAYS = 14
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Demandes Nouveau ou Contacté sans date de départ ni montant (candidates à la relance). */
export function incompleteQuoteWhere(): Prisma.QuoteRequestWhereInput {
  return { ...NOT_ARCHIVED, status: { in: ['NOUVEAU', 'CONTACTE'] }, startDate: null, quoteTotalAmount: null, depositPaidAt: null, balancePaidAt: null }
}

export type StaleQuote = {
  id: string
  reference: string
  firstName: string
  lastName: string
  phone: string
  email: string
  status: string
  circuitTitle: string | null
  circuitSlug: string | null
  serviceType: string | null
  locale: string
  startDate: Date | null
  endDate: Date | null
  selectedDurationDays: number | null
  adults: number
  children: number
  lastActivity: Date
  /** E-mail de relance automatique envoyé depuis le dernier signe de vie */
  autoFollowUpAt: Date | null
  idleDays: number
  /** Date à laquelle la demande passera en « Perdu » sans nouvel échange */
  lostOn: Date
}

/**
 * Demandes sans date ni montant, sans signe de vie depuis au moins `minDays` jours.
 * Signe de vie : création, prise de contact, modification de la fiche ou échange noté au journal (hors notes automatiques).
 */
export async function findStaleIncompleteQuotes(minDays = STALE_FOLLOW_UP_DAYS, now = new Date()): Promise<StaleQuote[]> {
  const quotes = await prisma.quoteRequest.findMany({
    where: { ...incompleteQuoteWhere(), updatedAt: { lt: new Date(now.getTime() - minDays * DAY) } },
    select: { id: true, reference: true, firstName: true, lastName: true, phone: true, email: true, status: true, circuitTitle: true, circuitSlug: true, serviceType: true, locale: true, startDate: true, endDate: true, selectedDurationDays: true, adults: true, children: true, createdAt: true, updatedAt: true, contactedAt: true },
    orderBy: { updatedAt: 'asc' },
  })
  if (!quotes.length) return []
  const latest = await prisma.quoteInteraction
    .groupBy({ by: ['quoteId'], where: { quoteId: { in: quotes.map((q) => q.id) }, author: { notIn: [EXPIRY_AUTHOR, EMAIL_CHECK_AUTHOR] } }, _max: { occurredAt: true } })
    .catch(() => [] as { quoteId: string; _max: { occurredAt: Date | null } }[])
  const lastNote = new Map(latest.map((r) => [r.quoteId, r._max.occurredAt]))
  const autoSent = await prisma.quoteInteraction
    .groupBy({ by: ['quoteId'], where: { quoteId: { in: quotes.map((q) => q.id) }, author: EXPIRY_AUTHOR, summary: { startsWith: AUTO_FOLLOW_UP_PREFIX } }, _max: { occurredAt: true } })
    .catch(() => [] as { quoteId: string; _max: { occurredAt: Date | null } }[])
  const lastAuto = new Map(autoSent.map((r) => [r.quoteId, r._max.occurredAt]))
  return quotes
    .map((q) => {
      const lastActivity = new Date(Math.max(q.createdAt.getTime(), q.updatedAt.getTime(), q.contactedAt?.getTime() ?? 0, lastNote.get(q.id)?.getTime() ?? 0))
      const auto = lastAuto.get(q.id)
      return {
        id: q.id, reference: q.reference, firstName: q.firstName, lastName: q.lastName, phone: q.phone, email: q.email, status: q.status, circuitTitle: q.circuitTitle,
        circuitSlug: q.circuitSlug, serviceType: q.serviceType, locale: q.locale, startDate: q.startDate, endDate: q.endDate, selectedDurationDays: q.selectedDurationDays, adults: q.adults, children: q.children,
        lastActivity,
        autoFollowUpAt: auto && auto.getTime() >= lastActivity.getTime() ? auto : null,
        idleDays: Math.floor((now.getTime() - lastActivity.getTime()) / DAY),
        lostOn: new Date(lastActivity.getTime() + STALE_LOST_DAYS * DAY),
      }
    })
    .filter((q) => q.idleDays >= minDays)
    .sort((a, b) => b.idleDays - a.idleDays)
}

let running: Promise<number> | null = null
let lastRun = 0
const MIN_INTERVAL = 5 * 60_000

/** Applique la règle (au plus toutes les 5 minutes par serveur). Renvoie le nombre de demandes classées. */
export function expireOutdatedQuotes(force = false): Promise<number> {
  if (running) return running
  if (!force && Date.now() - lastRun < MIN_INTERVAL) return Promise.resolve(0)
  running = (async () => {
    try {
      const now = new Date()
      const outdated = await prisma.quoteRequest.findMany({ where: expiredQuoteWhere(now), select: { id: true, startDate: true, status: true } })
      const paid = await quotesWithPayment(outdated.map((q) => q.id))
      const quotes = outdated.filter((q) => !paid.has(q.id))
      for (const q of quotes) {
        await prisma.$transaction([
          // Condition répétée : ne rien écraser si le statut a changé entre-temps.
          prisma.quoteRequest.updateMany({ where: { id: q.id, ...expiredQuoteWhere(now) }, data: { status: 'PERDU', lostAt: now } }),
          prisma.quoteInteraction.create({
            data: {
              quoteId: q.id,
              occurredAt: now,
              channel: 'AUTRE',
              direction: 'SORTANT',
              summary: `Classée « Perdu » automatiquement : date de départ du ${fmt(q.startDate!)} dépassée sans confirmation du client. Aucun message envoyé au client. Pour relancer la demande : changez d’abord les dates du voyage, puis le statut.`,
              author: EXPIRY_AUTHOR,
            },
          }),
        ])
      }
      // Sans date ni montant, sans nouvelles depuis 30 jours : Perdu.
      const stale = await findStaleIncompleteQuotes(STALE_LOST_DAYS, now)
      for (const q of stale) {
        await prisma.$transaction(async (tx) => {
          // Condition répétée : ne rien faire si la demande a été complétée ou modifiée entre-temps.
          const done = await tx.quoteRequest.updateMany({ where: { id: q.id, ...incompleteQuoteWhere(), updatedAt: { lt: new Date(now.getTime() - STALE_LOST_DAYS * DAY) } }, data: { status: 'PERDU', lostAt: now } })
          if (!done.count) return
          await tx.quoteInteraction.create({
            data: {
              quoteId: q.id,
              occurredAt: now,
              channel: 'AUTRE',
              direction: 'SORTANT',
              summary: `Classée « Perdu » automatiquement : ni date de départ ni montant, et aucune nouvelle depuis le ${fmtMg(q.lastActivity)} (${STALE_LOST_DAYS} jours). Aucun message envoyé au client. Pour la reprendre : remettez le statut Nouveau ou Contacté et notez l’échange dans le journal.`,
              author: EXPIRY_AUTHOR,
            },
          })
        })
      }
      // Sans nouvelles depuis 7 jours : un e-mail de relance automatique, une seule fois.
      const remindable = (await findStaleIncompleteQuotes(STALE_FOLLOW_UP_DAYS, now)).filter((q) => q.idleDays < STALE_LOST_DAYS && !q.autoFollowUpAt && EMAIL_RE.test(q.email))
      // Adresse refusée par la messagerie du client : pas d'e-mail automatique (contact par WhatsApp)
      const badRemind = await emailIssues(remindable.map((q) => q.id))
      const toRemind = remindable.filter((q) => !badRemind.has(q.id))
      for (const q of toRemind) {
        // Note d'abord (évite un double envoi si la règle tourne deux fois), puis envoi.
        const note = await prisma.quoteInteraction.create({
          data: { quoteId: q.id, occurredAt: now, channel: 'EMAIL', direction: 'SORTANT', author: EXPIRY_AUTHOR, summary: `${AUTO_FOLLOW_UP_PREFIX} envoyée par e-mail à ${q.email} : informations manquantes demandées au client.` },
        })
        try {
          await sendFollowUpEmail(q)
        } catch (error) {
          console.error('[quote-expiry] Relance automatique non envoyée :', q.reference, error)
          await prisma.quoteInteraction.update({ where: { id: note.id }, data: { summary: `${AUTO_FOLLOW_UP_PREFIX} : l’e-mail à ${q.email} n’a pas pu partir. Relancez le client vous-même (WhatsApp ou téléphone).` } }).catch(() => {})
        }
      }
      // Voyages terminés récemment : lettre de remerciement, une seule fois.
      const thanked = await sendThankYouLetters(now)
      lastRun = Date.now()
      return quotes.length + stale.length + toRemind.length + thanked
    } catch (error) {
      console.error('[quote-expiry] Règle « date dépassée » non appliquée :', error)
      return 0
    } finally {
      running = null
    }
  })()
  return running
}

/** Lettres de remerciement des voyages terminés depuis moins de THANKS_WINDOW_DAYS jours. Renvoie le nombre envoyé. */
async function sendThankYouLetters(now: Date): Promise<number> {
  const since = new Date(now.getTime() - (THANKS_WINDOW_DAYS + 60) * DAY)
  const candidates = await prisma.quoteRequest.findMany({
    where: { status: 'CONFIRME', OR: [{ startDate: { gte: since } }, { acceptedStartDate: { gte: since } }] },
    select: { id: true, reference: true, firstName: true, email: true, locale: true, circuitTitle: true, status: true, startDate: true, endDate: true, acceptedStartDate: true, acceptedEndDate: true, selectedDurationDays: true },
  })
  const recent = candidates.filter((q) => {
    const last = tripLastDay(q)
    return isTripFinished(q, now) && !!last && now.getTime() - last.getTime() <= (THANKS_WINDOW_DAYS + 1) * DAY && EMAIL_RE.test(q.email)
  })
  if (!recent.length) return 0
  const already = await prisma.quoteInteraction.findMany({ where: { quoteId: { in: recent.map((q) => q.id) }, author: EXPIRY_AUTHOR, summary: { startsWith: THANKS_PREFIX } }, select: { quoteId: true } })
  const done = new Set(already.map((a) => a.quoteId))
  for (const id of (await emailIssues(recent.map((q) => q.id))).keys()) done.add(id)
  let sent = 0
  for (const q of recent.filter((r) => !done.has(r.id))) {
    // Note d'abord (évite un double envoi), puis envoi.
    const note = await prisma.quoteInteraction.create({
      data: { quoteId: q.id, occurredAt: now, channel: 'EMAIL', direction: 'SORTANT', author: EXPIRY_AUTHOR, summary: `${THANKS_PREFIX} envoyée automatiquement à ${q.email} (voyage terminé).` },
    })
    try {
      await sendThankYouEmail(q)
      sent++
    } catch (error) {
      console.error('[quote-expiry] Lettre de remerciement non envoyée :', q.reference, error)
      await prisma.quoteInteraction.update({ where: { id: note.id }, data: { summary: `${THANKS_PREFIX} : l’e-mail à ${q.email} n’a pas pu partir. Remerciez le client vous-même (WhatsApp ou e-mail).` } }).catch(() => {})
    }
  }
  return sent
}
