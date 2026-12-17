/** Programme personnalisé : types et limites partagés entre l'Admin (navigateur) et le serveur. */
export type ProgrammeDay = {
  /** Lieux du jour, sans « Jour N : » (la numérotation est automatique) */
  place: string
  text: string
  /** Circuit d'où vient le jour (sert aux parcs nationaux cités dans le PDF) */
  circuit?: string | null
}

export const PROGRAMME_LIMITS = { days: 60, place: 160, text: 1500, title: 160, intro: 1500 } as const
