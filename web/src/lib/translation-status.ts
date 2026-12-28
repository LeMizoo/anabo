import { createClient } from 'next-sanity'
import { sanityConfig } from '@/lib/sanity'

/**
 * Pages à aligner (28/12/2026 ; toute modification compte : texte, image, bloc) : une page Sanity existe en un document par langue (pages : même « Groupe de
 * traduction » ; pages juridiques : même « Page »). Quand une langue est publiée et que les autres versions n'ont pas
 * été republiées depuis, l'Admin le signale (« Pages à aligner », cloche, rappel du matin), avec un lien vers chaque version
 * dans Studio. L'alerte disparaît d'elle-même quand les autres langues sont republiées, ou avec « Rien à reporter »
 * (mémorisé dans le document Sanity `translationChecks`, jamais affiché sur le site).
 */

export const STUDIO_URL = 'https://anabo-roadtrip.sanity.studio'
export const TRANSLATION_CHECK_ID = 'translationChecks'
export const TRANSLATION_CHECK_TYPE = 'translationCheck'
/** Délai laissé pour faire les autres langues avant l'alerte ; deux versions publiées à moins d'une heure d'écart sont « ensemble ». */
export const TRANSLATION_GRACE_MS = 60 * 60 * 1000
/** Seules les modifications publiées à partir de cette date sont suivies (pas d'anciens écarts à la mise en service). */
export const TRANSLATION_WATCH_FROM = '2026-12-21T00:00:00Z'

export const LANGUAGE_LABEL: Record<string, string> = { fr: 'Français', en: 'English', it: 'Italiano' }

type SanityDoc = { _id: string; _type: string; _updatedAt: string; language?: string; title?: string; group?: string }
type Ack = { _key?: string; group?: string; at?: string }

export type TranslationVersion = { id: string; type: string; language: string; title: string; updatedAt: string; studioUrl: string }
export type TranslationTodo = {
  group: string
  title: string
  kind: 'page' | 'legal'
  /** Version(s) publiée(s) en dernier */
  updated: TranslationVersion[]
  /** Versions pas republiées depuis */
  behind: TranslationVersion[]
  latestAt: string
}

export const studioEditUrl = (id: string, type: string) => `${STUDIO_URL}/intent/edit/id=${encodeURIComponent(id)};type=${encodeURIComponent(type)}/`

export function sanityTranslationClient(write = false) {
  return createClient({
    ...sanityConfig,
    useCdn: false,
    token: write ? process.env.SANITY_API_WRITE_TOKEN : process.env.SANITY_API_WRITE_TOKEN || undefined,
  })
}

const QUERY = `{
  "docs": *[_type in ["page", "legalPage"] && !(_id in path("drafts.**")) && defined(language)]{
    _id, _type, _updatedAt, language, title,
    "group": select(_type == "page" => "page:" + coalesce(translationGroup, slug.current), "legal:" + key)
  },
  "acks": *[_id == $ackId][0].acks
}`

const ORDER = ['fr', 'en', 'it']

/** Calcul pur (testable) : groupes dont une langue a été publiée et les autres pas depuis. */
export function computeTranslationTodos(docs: SanityDoc[], acks: Ack[] = [], now = Date.now()): TranslationTodo[] {
  const ackAt = new Map(acks.filter((a) => a.group && a.at).map((a) => [a.group as string, a.at as string]))
  const groups = new Map<string, SanityDoc[]>()
  for (const doc of docs) {
    if (!doc.group || !doc.language) continue
    groups.set(doc.group, [...(groups.get(doc.group) || []), doc])
  }
  const todos: TranslationTodo[] = []
  for (const [group, list] of groups) {
    if (list.length < 2) continue
    const latest = list.reduce((a, b) => (Date.parse(a._updatedAt) >= Date.parse(b._updatedAt) ? a : b))
    const latestMs = Date.parse(latest._updatedAt)
    if (latest._updatedAt < TRANSLATION_WATCH_FROM || now - latestMs < TRANSLATION_GRACE_MS) continue
    const ack = ackAt.get(group)
    if (ack && Date.parse(ack) >= latestMs) continue
    const version = (d: SanityDoc): TranslationVersion => ({
      id: d._id,
      type: d._type,
      language: d.language as string,
      title: d.title || group,
      updatedAt: d._updatedAt,
      studioUrl: studioEditUrl(d._id, d._type),
    })
    const byLang = (a: SanityDoc, b: SanityDoc) => ORDER.indexOf(a.language || '') - ORDER.indexOf(b.language || '')
    const behind = list.filter((d) => latestMs - Date.parse(d._updatedAt) > TRANSLATION_GRACE_MS).sort(byLang)
    if (behind.length === 0) continue
    const updated = list.filter((d) => !behind.includes(d)).sort(byLang)
    const fr = list.find((d) => d.language === 'fr')
    todos.push({
      group,
      title: (fr || latest).title || group,
      kind: latest._type === 'legalPage' ? 'legal' : 'page',
      updated: updated.map(version),
      behind: behind.map(version),
      latestAt: latest._updatedAt,
    })
  }
  return todos.sort((a, b) => b.latestAt.localeCompare(a.latestAt))
}

export type TranslationRowStatus = 'todo' | 'pending' | 'dismissed' | 'aligned' | 'old'
export type TranslationRow = {
  group: string
  title: string
  kind: 'page' | 'legal'
  latestAt: string
  /** Version de chaque langue (absente : la page n'existe pas dans cette langue) */
  versions: Partial<Record<string, TranslationVersion>>
  /** Langues pas republiées depuis la dernière modification (plus d'1 h d'écart) */
  behind: string[]
  /** Langues sans version */
  missing: string[]
  /**
   * todo : à aligner (alerte) · pending : modifiée il y a moins d'1 h, autres langues pas encore faites ·
   * dismissed : « Rien à reporter » noté · aligned : toutes les langues publiées ensemble · old : écart antérieur au suivi
   */
  status: TranslationRowStatus
  ackAt?: string
}

/** Calcul pur (testable) : état de chaque page, de la plus récemment modifiée à la plus ancienne. */
export function computeTranslationRows(docs: SanityDoc[], acks: Ack[] = [], now = Date.now()): TranslationRow[] {
  const todoGroups = new Set(computeTranslationTodos(docs, acks, now).map((t) => t.group))
  const ackAt = new Map(acks.filter((a) => a.group && a.at).map((a) => [a.group as string, a.at as string]))
  const groups = new Map<string, SanityDoc[]>()
  for (const doc of docs) {
    if (!doc.group || !doc.language) continue
    groups.set(doc.group, [...(groups.get(doc.group) || []), doc])
  }
  const rows: TranslationRow[] = []
  for (const [group, list] of groups) {
    const latest = list.reduce((a, b) => (Date.parse(a._updatedAt) >= Date.parse(b._updatedAt) ? a : b))
    const latestMs = Date.parse(latest._updatedAt)
    const versions: TranslationRow['versions'] = {}
    for (const d of list) {
      versions[d.language as string] = { id: d._id, type: d._type, language: d.language as string, title: d.title || group, updatedAt: d._updatedAt, studioUrl: studioEditUrl(d._id, d._type) }
    }
    const behind = ORDER.filter((l) => versions[l] && latestMs - Date.parse(versions[l]!.updatedAt) > TRANSLATION_GRACE_MS)
    const recent = ORDER.filter((l) => versions[l] && latestMs - Date.parse(versions[l]!.updatedAt) <= TRANSLATION_GRACE_MS)
    const ack = ackAt.get(group)
    let status: TranslationRowStatus = 'aligned'
    if (todoGroups.has(group)) status = 'todo'
    else if (list.length > 1 && ack && Date.parse(ack) >= latestMs) status = 'dismissed'
    else if (list.length > 1 && now - latestMs < TRANSLATION_GRACE_MS && recent.length < list.length) status = 'pending'
    else if (behind.length > 0) status = 'old'
    const fr = list.find((d) => d.language === 'fr')
    rows.push({
      group,
      title: (fr || latest).title || group,
      kind: latest._type === 'legalPage' ? 'legal' : 'page',
      latestAt: latest._updatedAt,
      versions,
      behind: status === 'pending' ? ORDER.filter((l) => versions[l] && !recent.includes(l)) : behind,
      missing: ORDER.filter((l) => !versions[l]),
      status,
      ackAt: ack,
    })
  }
  return rows.sort((a, b) => b.latestAt.localeCompare(a.latestAt))
}

/** Toutes les pages et leur état (rubrique « Pages à aligner »). En cas d'erreur : null (Sanity injoignable). */
export async function getTranslationOverview(now = Date.now()): Promise<{ todos: TranslationTodo[]; rows: TranslationRow[] } | null> {
  try {
    const { docs, acks } = await sanityTranslationClient().fetch<{ docs: SanityDoc[]; acks: Ack[] | null }>(QUERY, { ackId: TRANSLATION_CHECK_ID })
    return { todos: computeTranslationTodos(docs || [], acks || [], now), rows: computeTranslationRows(docs || [], acks || [], now) }
  } catch {
    return null
  }
}

/** Pages à aligner, lues dans Sanity. En cas d'erreur (Sanity injoignable) : liste vide, rien n'est bloqué. */
export async function getTranslationTodos(now = Date.now()): Promise<TranslationTodo[]> {
  try {
    const { docs, acks } = await sanityTranslationClient().fetch<{ docs: SanityDoc[]; acks: Ack[] | null }>(QUERY, { ackId: TRANSLATION_CHECK_ID })
    return computeTranslationTodos(docs || [], acks || [], now)
  } catch {
    return []
  }
}
