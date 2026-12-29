import 'server-only'
import { cache } from 'react'
import type { Locale } from './i18n'
import { getImageUrl, sanityClient } from './sanity'

/**
 * Contenu éditorial des circuits, saisi dans Sanity Studio (avant le 21/12/2026, codé en dur dans web/src/lib) :
 * fiches circuit (saison, groupe, « Bientôt », parcs MNP), escapades, lieux du carrousel et textes communs.
 * Un seul appel par rendu (cache React) ; mis en cache 5 min par Next et vidé par le webhook Sanity (tag « sanity »).
 */
export const SANITY_TAG = 'sanity'

export type L = Record<Locale, string>
export type CircuitBestSeason = 'DRY' | 'RAINY' | 'YEAR_DRY' | 'YEAR'
export type TourGroup = 'classic' | 'beyond' | 'escapes'
export type PlaceCategory = 'national_park' | 'reserve' | 'hotel' | 'restaurant'

export type Park = { name: string; url: string; areaHa: number; lemurs?: number; birds?: number; unesco: boolean }

export type CircuitInfo = {
  slug: string
  group: 'classic' | 'beyond'
  order: number | null
  comingSoon: boolean
  season: { marks: CircuitBestSeason; label?: L; why?: L }
  parks: Park[]
  /** Envies auxquelles le circuit répond (codes de trip-preferences) ; vide = valeurs de départ du code */
  interests: string[]
}

export type ShortEscape = { id: string; title: L; when: L; length: L; summary: L; days: L[]; note?: L }

export type Place = {
  id: string
  name: L
  specialty: L
  categories: PlaceCategory[]
  townOrArea: string
  region: string
  address?: L
  imageUrl: string | null
  alt: L
  circuits: string[]
}

export type CircuitTexts = {
  seasonTitle: L
  seasonNote: L
  allYearLabel: L
  comingSoonLabel: L
  groupTitles: Record<TourGroup, string>
  escapesIntro: L
  escapesNote: L
}

export type Catalog = {
  circuits: Record<string, CircuitInfo>
  escapes: ShortEscape[]
  places: Place[]
  texts: CircuitTexts
}

type RawL = Partial<L> | null | undefined

/** Langue manquante dans Studio : on retombe sur une autre langue plutôt que d'afficher un vide. */
function norm(value: RawL): L {
  const fr = value?.fr || value?.en || value?.it || ''
  const en = value?.en || value?.fr || value?.it || ''
  const it = value?.it || value?.en || value?.fr || ''
  return { fr, en, it }
}
const normOpt = (value: RawL): L | undefined => (value && (value.fr || value.en || value.it) ? norm(value) : undefined)

const catalogQuery = /* groq */ `{
  "circuits": *[_type == "circuitInfo" && defined(slug) && !(_id in path("drafts.**"))]{
    slug, group, order, comingSoon, interests,
    season{ marks, label, why },
    "parks": parks[]->{ name, url, areaHa, lemurs, birds, unesco }
  },
  "escapes": *[_type == "shortEscape" && active != false && !(_id in path("drafts.**"))] | order(order asc){
    "id": coalesce(string::split(_id, "shortEscape-")[1], _id), title, when, length, summary, days, note
  },
  "places": *[_type == "place" && active != false && !(_id in path("drafts.**"))] | order(order asc){
    "id": coalesce(string::split(_id, "place-")[1], _id), name, specialty, categories, townOrArea, region, address,
    image, "alt": image.alt, circuits
  },
  "texts": *[_type == "circuitTexts" && !(_id in path("drafts.**"))][0]
}`

type RawCatalog = {
  circuits?: { slug: string; group?: string; order?: number; comingSoon?: boolean; interests?: string[] | null; season?: { marks?: CircuitBestSeason; label?: RawL; why?: RawL }; parks?: (Partial<Park> | null)[] }[]
  escapes?: { id: string; title?: RawL; when?: RawL; length?: RawL; summary?: RawL; days?: RawL[]; note?: RawL }[]
  places?: { id: string; name?: RawL; specialty?: RawL; categories?: PlaceCategory[]; townOrArea?: string; region?: string; address?: RawL; image?: Parameters<typeof getImageUrl>[0]; alt?: RawL; circuits?: string[] }[]
  texts?: { seasonTitle?: RawL; seasonNote?: RawL; allYearLabel?: RawL; comingSoonLabel?: RawL; groupTitles?: Partial<Record<TourGroup, string>>; escapesIntro?: RawL; escapesNote?: RawL } | null
}

function toCatalog(raw: RawCatalog | null): Catalog {
  const circuits: Record<string, CircuitInfo> = {}
  for (const c of raw?.circuits ?? []) {
    circuits[c.slug] = {
      slug: c.slug,
      group: c.group === 'classic' ? 'classic' : 'beyond',
      order: typeof c.order === 'number' ? c.order : null,
      comingSoon: c.comingSoon === true,
      interests: c.interests ?? [],
      season: { marks: c.season?.marks ?? 'YEAR', label: normOpt(c.season?.label), why: normOpt(c.season?.why) },
      parks: (c.parks ?? [])
        .filter((p): p is Partial<Park> & { name: string; url: string } => !!p?.name && !!p.url)
        .map((p) => ({ name: p.name, url: p.url, areaHa: p.areaHa ?? 0, lemurs: p.lemurs ?? undefined, birds: p.birds ?? undefined, unesco: p.unesco === true })),
    }
  }
  const t = raw?.texts
  return {
    circuits,
    escapes: (raw?.escapes ?? []).map((e) => ({
      id: e.id,
      title: norm(e.title),
      when: norm(e.when),
      length: norm(e.length),
      summary: norm(e.summary),
      days: (e.days ?? []).map(norm),
      note: normOpt(e.note),
    })),
    places: (raw?.places ?? []).map((p) => ({
      id: p.id,
      name: norm(p.name),
      specialty: norm(p.specialty),
      categories: p.categories?.length ? p.categories : ['national_park'],
      townOrArea: p.townOrArea ?? '',
      region: p.region ?? '',
      address: normOpt(p.address),
      imageUrl: getImageUrl(p.image, 800),
      alt: norm(p.alt),
      circuits: p.circuits ?? [],
    })),
    texts: {
      seasonTitle: norm(t?.seasonTitle),
      seasonNote: norm(t?.seasonNote),
      allYearLabel: norm(t?.allYearLabel),
      comingSoonLabel: norm(t?.comingSoonLabel),
      groupTitles: {
        classic: t?.groupTitles?.classic || 'Classic tours',
        beyond: t?.groupTitles?.beyond || 'Beyond the classic',
        escapes: t?.groupTitles?.escapes || 'Short escapes',
      },
      escapesIntro: norm(t?.escapesIntro),
      escapesNote: norm(t?.escapesNote),
    },
  }
}

/** Contenu des circuits lu dans Sanity. En cas d'erreur réseau : catalogue vide (le site s'affiche sans ces repères). */
export const getCatalog = cache(async (): Promise<Catalog> => {
  const raw = await sanityClient
    .fetch<RawCatalog>(catalogQuery, {}, { next: { revalidate: 300, tags: [SANITY_TAG] } })
    .catch((error) => {
      console.error('Sanity catalogue des circuits :', error)
      return null
    })
  return toCatalog(raw)
})

export const pickLang = (locale: string): Locale => (locale === 'fr' || locale === 'it' ? locale : 'en')
