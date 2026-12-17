/** Programme personnalisé : types et limites partagés entre l'Admin (navigateur) et le serveur. */
export type ProgrammeDay = {
  /** Lieux du jour, sans « Jour N : » (la numérotation est automatique) */
  place: string
  text: string
  /** Circuit d'où vient le jour (sert aux parcs nationaux cités dans le PDF) */
  circuit?: string | null
}

export const PROGRAMME_LIMITS = { days: 60, place: 160, text: 1500, title: 160, intro: 1500 } as const

export type RequestedDuration = { days: number; source: 'saisie' | 'dates' | 'message'; detail: string } | null

/**
 * Nombre de jours demandé par le client : celui saisi par l'équipe (« Honorer la demande »), sinon ses dates,
 * sinon une durée écrite dans son message (« 14 days », « 10 jours », « 12 giorni »).
 * La durée retenue (« Préparation du voyage ») est la décision de l'équipe, pas la demande du client.
 */
export function requestedDuration(q: { startDate: Date | null; endDate: Date | null; message: string | null; saved?: number | null }): RequestedDuration {
  if (q.saved && q.saved > 0) return { days: q.saved, source: 'saisie', detail: 'saisi par l’équipe' }
  if (q.startDate && q.endDate && q.endDate >= q.startDate) {
    const days = Math.round((q.endDate.getTime() - q.startDate.getTime()) / 86_400_000) + 1
    return { days, source: 'dates', detail: 'd’après les dates de la demande' }
  }
  const match = (q.message || '').match(/\b(\d{1,2})[\s-]*(days?|jours?|giorni|giorno|tage?n?|nights?|nuits?|notti)\b/i)
  if (match) {
    const n = Number(match[1])
    if (n >= 1 && n <= 60) return { days: n, source: 'message', detail: `repéré dans son message : « ${match[0]} »` }
  }
  return null
}
