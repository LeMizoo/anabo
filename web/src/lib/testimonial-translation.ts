/** Traductions facultatives d'un témoignage Sanity écrit dans une autre langue (ex. malgache). */
export type TestimonialTranslations = { fr?: string | null; en?: string | null; it?: string | null } | null

/** Traduction à afficher sous l'original, dans la langue du visiteur ; null si absente ou identique. */
export function testimonialTranslation(
  translations: TestimonialTranslations | undefined,
  locale: string,
  content: string,
): string | null {
  const value = translations?.[locale as 'fr' | 'en' | 'it']?.trim()
  if (!value || value === content.trim()) return null
  return value
}
