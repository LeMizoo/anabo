import type { Prisma } from '@/generated/prisma/client'
import { prisma } from '@/lib/prisma'
import { NOT_ARCHIVED } from '@/lib/quote-archive'

/**
 * Règle « date de départ dépassée » :
 * une demande Nouveau, Contacté ou Devis envoyé dont la date de départ est passée
 * (le lendemain du départ, heure de Madagascar) sans confirmation du client
 * est classée « Perdu » automatiquement. Aucun e-mail n'est envoyé au client.
 * Une note est ajoutée à l'historique des échanges de la demande.
 *
 * Pour la relancer : changer d'abord les dates du voyage dans la fiche, puis le statut.
 *
 * Règle « sans nouvelles » : une demande Nouveau ou Contacté sans date de départ ni montant
 * est « à relancer » après 7 jours sans signe de vie (création, échange noté au journal, modification de la fiche),
 * puis classée « Perdu » automatiquement après 30 jours, avec une note. Aucun e-mail n'est envoyé au client.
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
  return { ...NOT_ARCHIVED, status: { in: [...OPEN_STATUSES] }, startDate: { lt: madagascarToday(now) } }
}

const fmt = (d: Date) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric' }).format(d)

const DAY = 86_400_000
const fmtMg = (d: Date) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Indian/Antananarivo', day: '2-digit', month: '2-digit', year: 'numeric' }).format(d)
export const STALE_FOLLOW_UP_DAYS = 7
export const STALE_LOST_DAYS = 30

/** Demandes Nouveau ou Contacté sans date de départ ni montant (candidates à la relance). */
export function incompleteQuoteWhere(): Prisma.QuoteRequestWhereInput {
  return { ...NOT_ARCHIVED, status: { in: ['NOUVEAU', 'CONTACTE'] }, startDate: null, quoteTotalAmount: null }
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
  lastActivity: Date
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
    select: { id: true, reference: true, firstName: true, lastName: true, phone: true, email: true, status: true, circuitTitle: true, createdAt: true, updatedAt: true, contactedAt: true },
    orderBy: { updatedAt: 'asc' },
  })
  if (!quotes.length) return []
  const latest = await prisma.quoteInteraction
    .groupBy({ by: ['quoteId'], where: { quoteId: { in: quotes.map((q) => q.id) }, author: { not: EXPIRY_AUTHOR } }, _max: { occurredAt: true } })
    .catch(() => [] as { quoteId: string; _max: { occurredAt: Date | null } }[])
  const lastNote = new Map(latest.map((r) => [r.quoteId, r._max.occurredAt]))
  return quotes
    .map((q) => {
      const lastActivity = new Date(Math.max(q.createdAt.getTime(), q.updatedAt.getTime(), q.contactedAt?.getTime() ?? 0, lastNote.get(q.id)?.getTime() ?? 0))
      return {
        id: q.id, reference: q.reference, firstName: q.firstName, lastName: q.lastName, phone: q.phone, email: q.email, status: q.status, circuitTitle: q.circuitTitle,
        lastActivity,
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
      const quotes = await prisma.quoteRequest.findMany({ where: expiredQuoteWhere(now), select: { id: true, startDate: true, status: true } })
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
      lastRun = Date.now()
      return quotes.length + stale.length
    } catch (error) {
      console.error('[quote-expiry] Règle « date dépassée » non appliquée :', error)
      return 0
    } finally {
      running = null
    }
  })()
  return running
}
