import { quoteStatusColor, quoteStatusLabel } from '@/lib/quote-status'
import { tripEnd } from '@/lib/fleet-capacity'

/**
 * Statut « Terminé » : calculé, jamais saisi. Un voyage confirmé dont la date de retour est passée
 * s'affiche « Terminé » ; le statut enregistré reste « Confirmé » (aucune donnée modifiée).
 */
export type TripStatusFields = {
  status: string
  startDate: Date | null
  endDate: Date | null
  acceptedStartDate?: Date | null
  acceptedEndDate?: Date | null
  selectedDurationDays?: number | null
}

const DAY = 86_400_000
const utcToday = (now = new Date()) => Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())

/** Dernier jour du voyage (dates acceptées par le client en priorité). */
export function tripLastDay(q: TripStatusFields) {
  const start = q.acceptedStartDate || q.startDate
  if (!start) return null
  return tripEnd(start, q.acceptedEndDate || q.endDate, q.selectedDurationDays ?? null)
}

/** Voyage confirmé dont le dernier jour est passé (le lendemain du retour, heure UTC). */
export function isTripFinished(q: TripStatusFields, now = new Date()) {
  if (q.status !== 'CONFIRME') return false
  const last = tripLastDay(q)
  return !!last && last.getTime() < utcToday(now)
}

/** Libellé et couleur affichés (« Terminé » pour un voyage confirmé passé). */
export function displayStatus(q: TripStatusFields, now = new Date()) {
  if (isTripFinished(q, now)) return { label: 'Terminé', color: 'bg-slate-700 text-white', finished: true }
  return { label: quoteStatusLabel(q.status), color: quoteStatusColor(q.status), finished: false }
}

export type SettlementFields = TripStatusFields & {
  quoteTotalAmount: number | null
  balancePaidAt: Date | null
  assignedDriverId: string | null
  driverAmount: number | null
  driverPaidAt: Date | null
  archivedAt?: Date | null
}

/** Ce qui reste à régler sur un voyage terminé, avant de proposer l'archivage. */
export function settlementChecklist(q: SettlementFields) {
  const balanceDue = (q.quoteTotalAmount ?? 0) > 0 && !q.balancePaidAt
  const driverDue = !!q.assignedDriverId && (q.driverAmount ?? 0) > 0 && !q.driverPaidAt
  return { balanceDue, driverDue, settled: !balanceDue && !driverDue }
}

/** Voyage terminé, tout réglé, pas encore archivé : archivage proposé. */
export function isReadyToArchive(q: SettlementFields, now = new Date()) {
  return !q.archivedAt && isTripFinished(q, now) && settlementChecklist(q).settled
}

/** Nombre de jours depuis la fin du voyage (pour l'affichage). */
export function daysSinceTripEnd(q: TripStatusFields, now = new Date()) {
  const last = tripLastDay(q)
  return last ? Math.max(0, Math.floor((utcToday(now) - last.getTime()) / DAY)) : null
}
