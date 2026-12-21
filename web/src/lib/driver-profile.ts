import 'server-only'
import type { Locale } from '@/lib/i18n'
import { sanityClient } from '@/lib/sanity'
import { SANITY_TAG } from '@/lib/content'

/** Profil du chauffeur-guide (/chauffeur-guide) : textes dans Sanity, menu « Profil du chauffeur-guide » (21/12/2026). */
export type DriverProfileTexts = {
  meta?: string
  eyebrow?: string
  title?: string
  subtitle?: string
  intro?: string
  facts?: { _key: string; icon?: string; label?: string; text?: string; linkText?: string; linkUrl?: string }[]
  reviewsSummary?: string
  whyTitle?: string
  why?: { _key: string; icon?: string; title?: string; text?: string }[]
  circuitsTitle?: string
  circuitsIntro?: string
  custom?: string
  escapesTitle?: string
  escapesIntro?: string
  reviewsTitle?: string
  reviewsTagline?: string
  cta?: string
  about?: string
}

/** Une erreur de Sanity est relancée : le site garde alors la dernière version en cache. */
export async function getDriverProfile(locale: Locale): Promise<DriverProfileTexts | null> {
  return sanityClient.fetch<DriverProfileTexts | null>(`*[_id == "driverProfile"][0][$locale]`, { locale }, { next: { revalidate: 300, tags: [SANITY_TAG] } })
}
