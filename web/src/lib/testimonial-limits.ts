/** Limites d'un témoignage client (formulaire « Mes voyages », contrôles serveur et Admin). */
export const TESTIMONIAL_LIMITS = {
  nameMin: 2,
  nameMax: 60,
  countryMax: 60,
  contentMin: 30,
  contentMax: 2000,
} as const
