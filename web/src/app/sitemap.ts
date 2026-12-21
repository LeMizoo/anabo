import type { MetadataRoute } from 'next'
import { sanityClient } from '@/lib/sanity'
import { locales, type Locale } from '@/lib/i18n'
import { SITE_URL } from '@/lib/site'
import { offersEnabled } from '@/lib/marketing'

type SitemapPage = {
  _id: string
  _updatedAt?: string
  language?: Locale
  pageType?: string
  translationGroup?: string
  slug?: string
}

export const revalidate = 300

// Pages qui redirigent ailleurs : jamais dans le sitemap (Search Console signalerait des redirections).
const EXCLUDED_SLUGS = new Set(['gallery'])

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_URL
  const pages = await sanityClient.fetch<SitemapPage[]>(`
    *[_type == "page" && !(_id in path("drafts.**")) && language in $locales]{
      _id,
      _updatedAt,
      language,
      pageType,
      translationGroup,
      "slug": slug.current
    }
  `, { locales })

  const pagesByGroup = new Map<string, SitemapPage[]>()
  for (const page of pages) {
    const group = page.translationGroup || page._id
    const translations = pagesByGroup.get(group) || []
    translations.push(page)
    pagesByGroup.set(group, translations)
  }

  const entries: MetadataRoute.Sitemap = []
  for (const translations of pagesByGroup.values()) {
    const slug =
      translations.find((page) => page.language === 'en')?.slug ||
      translations.find((page) => page.language === 'fr')?.slug ||
      translations[0]?.slug
    if (!slug && !translations.some((page) => page.pageType === 'home')) continue
    if (slug && EXCLUDED_SLUGS.has(slug)) continue

    const routeFor = (page: SitemapPage) =>
      page.pageType === 'home' ? `/${page.language}` : `/${page.language}/${slug}`

    const languages = Object.fromEntries(
      translations
        .filter((page): page is SitemapPage & { language: Locale } =>
          Boolean(page.language && (page.pageType === 'home' || slug)),
        )
        .map((page) => [page.language, `${baseUrl}${routeFor(page)}`]),
    )

    for (const page of translations) {
      if (!page.language || (!slug && page.pageType !== 'home')) continue
      entries.push({
        url: `${baseUrl}${routeFor(page)}`,
        lastModified: page._updatedAt ? new Date(page._updatedAt) : new Date(),
        changeFrequency: 'weekly',
        priority: page.pageType === 'home' ? 1 : 0.7,
        alternates: { languages },
      })
    }
  }

  // Page Promotions (route du site, hors Sanity), seulement si les offres sont affichées
  if (await offersEnabled()) for (const locale of locales) {
    entries.push({
      url: `${baseUrl}/${locale}/promotions`,
      changeFrequency: 'weekly',
      priority: 0.8,
      alternates: { languages: Object.fromEntries(locales.map((code) => [code, `${baseUrl}/${code}/promotions`])) },
    })
  }

  // Profil du chauffeur-guide (route du site, hors Sanity)
  for (const locale of locales) {
    entries.push({
      url: `${baseUrl}/${locale}/chauffeur-guide`,
      changeFrequency: 'monthly',
      priority: 0.7,
      alternates: { languages: Object.fromEntries(locales.map((code) => [code, `${baseUrl}/${code}/chauffeur-guide`])) },
    })
  }

  for (const locale of locales) {
    const url = `${baseUrl}/${locale}/politique-cookies`
    entries.push({
      url,
      changeFrequency: 'yearly',
      priority: 0.2,
      alternates: {
        languages: Object.fromEntries(
          locales.map((translatedLocale) => [
            translatedLocale,
            `${baseUrl}/${translatedLocale}/politique-cookies`,
          ]),
        ),
      },
    })
  }

  // Conditions d'annulation : une page par langue, liées entre elles (hreflang).
  for (const locale of locales) {
    entries.push({
      url: `${baseUrl}/${locale}/annulation`,
      changeFrequency: 'yearly',
      priority: 0.3,
      alternates: {
        languages: Object.fromEntries(locales.map((code) => [code, `${baseUrl}/${code}/annulation`])),
      },
    })
  }

  const legalRoutes = [
    'privacy-policy',
    'terms',
    'disclaimer',
    'payment-terms',
    'cookie-preferences',
  ]

  for (const route of legalRoutes) {
    for (const locale of locales) {
      entries.push({
        url: `${baseUrl}/${locale}/${route}`,
        changeFrequency: 'yearly',
        priority: 0.2,
        alternates: {
          languages: Object.fromEntries(
            locales.map((code) => [code, `${baseUrl}/${code}/${route}`]),
          ),
        },
      })
    }
  }

  return entries
}
