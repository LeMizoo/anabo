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
      lastRun = Date.now()
      return quotes.length
    } catch (error) {
      console.error('[quote-expiry] Règle « date dépassée » non appliquée :', error)
      return 0
    } finally {
      running = null
    }
  })()
  return running
}
