/** Voyage affiché dans My Way et sur la page de suivi : avant, pendant, après. Aucune donnée interne de l'équipe. */
export type TripPhase = 'plan' | 'before' | 'during' | 'after'

/** Témoignage du voyageur pour ce voyage : déjà écrit (à relire, publié, non publié) ou pas encore (null). */
export type TripTestimonial = {
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | null
  defaults: { authorName: string; authorCountry: string; rating: number; content: string }
}

export type TripView = {
  reference: string
  title: string | null
  phase: TripPhase
  status: string
  startText: string | null
  endText: string | null
  /** Jours avant le départ (0 = aujourd'hui) */
  daysLeft: number | null
  /** Pendant le voyage : jour du voyage et nombre total de jours */
  dayNumber: number | null
  totalDays: number | null
  /** Programme partagé par l'équipe : étape du jour et du lendemain (la première étape avant le départ) */
  today: { place: string; text: string } | null
  tomorrow: { place: string; text: string } | null
  programmeHref: string | null
  trackHref: string
  /** Acompte encore attendu, montant déjà écrit dans la langue du voyageur */
  depositDue: string | null
  /** Voyage confirmé d'un compte connecté : formulaire de témoignage. Absent sur la page de suivi (simple lien, sans compte). */
  testimonial?: TripTestimonial
}
