import { expireOutdatedQuotes } from '@/lib/quote-expiry'
import { NOT_ARCHIVED } from '@/lib/quote-archive'
import { prisma } from '@/lib/prisma'
import { getCapacityReport } from '@/lib/fleet-capacity'
import { isReadyToArchive, isTripFinished } from '@/lib/trip-status'
import { openEmailIssues } from '@/lib/email-check'
import { countPendingTestimonials } from '@/lib/customer-testimonials'
import { getTranslationTodos } from '@/lib/translation-status'

const DAY = 86_400_000
export const FOLLOW_UP_DAYS = 7

export type AdminAlerts = {
  newRequests: number
  quotesToSend: number
  quotesToFollowUp: number
  capacityIssues: number
  depositsPending: number
  /** Demandes avec des documents envoyés par le client, pas encore consultés */
  documentsToReview: number
  /** Voyages terminés, tout réglé : archivage proposé */
  tripsToArchive: number
  /** Adresses e-mail refusées par la messagerie du client, pas encore corrigées */
  emailsBounced: number
  /** Témoignages écrits par les clients, pas encore publiés ni écartés */
  testimonialsToReview: number
  /** Pages Sanity modifiées dans une langue, pas encore dans les autres */
  translationsToDo: number
  total: number
}

/**
 * Actions à faire par l'équipe :
 * - nouvelles demandes pas encore traitées ;
 * - clients contactés dont le devis n'a pas encore été envoyé ;
 * - devis envoyés depuis plus de 7 jours sans réponse (à relancer).
 */
export async function getAdminAlerts(): Promise<AdminAlerts> {
  await expireOutdatedQuotes()
  const [newRequests, quotesToSend, quotesToFollowUp, capacity, depositsPending, documentsToReview, tripsToArchive, emailsBounced, testimonialsToReview, translationsToDo] = await Promise.all([
    prisma.quoteRequest.count({ where: { ...NOT_ARCHIVED, status: 'NOUVEAU' } }),
    prisma.quoteRequest.count({ where: { ...NOT_ARCHIVED, status: 'CONTACTE' } }),
    prisma.quoteRequest.count({
      where: { ...NOT_ARCHIVED, status: 'DEVIS_ENVOYE', quoteSentAt: { lt: new Date(Date.now() - FOLLOW_UP_DAYS * DAY) } },
    }),
    getCapacityReport().catch(() => ({ shortages: [], driverConflicts: [] })),
    // Voyages confirmés dont l'acompte n'est pas encore reçu (voyages terminés exclus, comme dans « À valider »)
    prisma.quoteRequest
      .findMany({ where: { ...NOT_ARCHIVED, status: 'CONFIRME', depositPaidAt: null }, select: { status: true, startDate: true, endDate: true, acceptedStartDate: true, acceptedEndDate: true, selectedDurationDays: true } })
      .then((rows) => rows.filter((q) => !isTripFinished(q)).length),
    // Table absente tant que la migration 0022 n'est pas passée : 0
    prisma.quoteDocument
      .findMany({ where: { source: 'CLIENT', seenAt: null, deletedAt: null }, select: { quoteId: true }, distinct: ['quoteId'] })
      // Documents des demandes de test exclus (le compte passe par les demandes, filtrées automatiquement)
      .then((rows) => (rows.length ? prisma.quoteRequest.count({ where: { id: { in: rows.map((r) => r.quoteId) } } }) : 0))
      .catch(() => 0),
    // Voyages terminés et réglés, pas encore archivés (archivage proposé, jamais automatique)
    prisma.quoteRequest
      .findMany({
        where: { ...NOT_ARCHIVED, status: 'CONFIRME', OR: [{ startDate: { lt: new Date() } }, { acceptedStartDate: { lt: new Date() } }] },
        select: { status: true, startDate: true, endDate: true, acceptedStartDate: true, acceptedEndDate: true, selectedDurationDays: true, quoteTotalAmount: true, balancePaidAt: true, assignedDriverId: true, driverAmount: true, driverPaidAt: true, archivedAt: true },
      })
      .then((rows) => rows.filter((q) => isReadyToArchive(q)).length)
      .catch(() => 0),
    openEmailIssues().then((rows) => rows.length).catch(() => 0),
    countPendingTestimonials(),
    getTranslationTodos().then((list) => list.length).catch(() => 0),
  ])
  // Chevauchements sans assez de véhicules/chauffeurs + doubles affectations d'un chauffeur.
  const capacityIssues = capacity.shortages.length + capacity.driverConflicts.length
  return {
    newRequests,
    quotesToSend,
    quotesToFollowUp,
    capacityIssues,
    depositsPending,
    documentsToReview,
    tripsToArchive,
    emailsBounced,
    testimonialsToReview,
    translationsToDo,
    total: newRequests + quotesToSend + quotesToFollowUp + capacityIssues + depositsPending + documentsToReview + tripsToArchive + emailsBounced + testimonialsToReview + translationsToDo,
  }
}
