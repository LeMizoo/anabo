import { prisma } from '@/lib/prisma'
import { NOT_ARCHIVED } from '@/lib/quote-archive'

const DAY = 86_400_000

export type AdminHeaderStats = {
  total: number
  thisMonth: number
  /** Même période du mois précédent (du 1er au même jour), pour la tendance */
  lastMonthSamePeriod: number
  toReply: number
  conversion: number | null
  confirmed: number
  decided: number
  toFollowUp: number
  departures: number
}

/**
 * Chiffres clés du tableau de bord, en miniature dans la barre du haut de l'Admin.
 * Mêmes définitions que le tableau de bord (demandes de test exclues automatiquement).
 */
export async function getAdminHeaderStats(now = new Date()): Promise<AdminHeaderStats | null> {
  const today = new Date(now.toISOString().slice(0, 10) + 'T00:00:00.000Z')
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
  const prevMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1))
  const prevMonthSameDay = new Date(Math.min(prevMonthStart.getTime() + (now.getTime() - monthStart.getTime()), monthStart.getTime()))
  try {
    const [total, thisMonth, lastMonthSamePeriod, toReply, confirmed, lost, toFollowUp, departures] = await Promise.all([
      prisma.quoteRequest.count(),
      prisma.quoteRequest.count({ where: { createdAt: { gte: monthStart } } }),
      prisma.quoteRequest.count({ where: { createdAt: { gte: prevMonthStart, lt: prevMonthSameDay } } }),
      prisma.quoteRequest.count({ where: { ...NOT_ARCHIVED, status: 'NOUVEAU' } }),
      prisma.quoteRequest.count({ where: { status: 'CONFIRME' } }),
      prisma.quoteRequest.count({ where: { status: 'PERDU' } }),
      prisma.quoteRequest.count({ where: { ...NOT_ARCHIVED, status: 'DEVIS_ENVOYE', quoteSentAt: { lt: new Date(now.getTime() - 7 * DAY) } } }),
      prisma.quoteRequest.count({
        where: { ...NOT_ARCHIVED, status: { in: ['CONFIRME', 'DEVIS_ENVOYE'] }, startDate: { gte: today, lte: new Date(today.getTime() + 60 * DAY) } },
      }),
    ])
    const decided = confirmed + lost
    return { total, thisMonth, lastMonthSamePeriod, toReply, conversion: decided > 0 ? Math.round((confirmed / decided) * 100) : null, confirmed, decided, toFollowUp, departures }
  } catch (error) {
    console.error('[admin] Chiffres de la barre du haut indisponibles :', error)
    return null
  }
}
