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
type StoredNote = { _key?: string; group?: string; points?: string[]; at?: string; doneAt?: string }

export type TranslationVersion = { id: string; type: string; language: string; title: string; updatedAt: string; studioUrl: string }
/** Point « À vérifier » (30/12/2026) : écart repéré par l'équipe, que les dates de publication ne montrent pas. */
export type TranslationNote = { key: string; group: string; title: string; points: string[]; at?: string; versions: TranslationVersion[] }
export type TranslationTodo = {
  group: string
  title: string
  kind: 'page' | 'legal'
  /** Version de référence (dernière vraie modification) */
  sourceId: string
  /** Version de référence, puis celles qui l'ont déjà rattrapée */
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
  "acks": *[_id == $ackId][0].acks,
  "notes": *[_id == $ackId][0].notes
}`

const ORDER = ['fr', 'en', 'it']

/** Date de publication précédente de chaque version (clé : _id), lue dans l'historique ; absente = inconnue. */
export type PrevPublished = Record<string, string | null | undefined>

/**
 * Référence d'une page : sa dernière VRAIE modification. Une publication qui rattrape une autre langue (juste avant,
 * cette version était en retard : une autre avait été publiée plus d'1 h après sa version précédente) n'est pas une
 * modification à reporter, sinon l'alerte s'inverserait après chaque alignement.
 */
export function referenceOf<T extends { _id: string; _updatedAt: string }>(list: T[], prev: PrevPublished = {}): T {
  const t = (d: T) => Date.parse(d._updatedAt)
  const genuine = list.filter((d) => {
    const p = prev[d._id]
    if (!p) return true
    const pm = Date.parse(p)
    return !list.some((o) => o !== d && t(o) > pm + TRANSLATION_GRACE_MS && t(o) <= t(d))
  })
  return (genuine.length ? genuine : list).reduce((a, b) => (t(a) >= t(b) ? a : b))
}

/** Calcul pur (testable) : groupes dont une langue a été modifiée et les autres pas depuis. */
export function computeTranslationTodos(docs: SanityDoc[], acks: Ack[] = [], now = Date.now(), prev: PrevPublished = {}): TranslationTodo[] {
  const ackAt = new Map(acks.filter((a) => a.group && a.at).map((a) => [a.group as string, a.at as string]))
  const groups = new Map<string, SanityDoc[]>()
  for (const doc of docs) {
    if (!doc.group || !doc.language) continue
    groups.set(doc.group, [...(groups.get(doc.group) || []), doc])
  }
  const todos: TranslationTodo[] = []
  for (const [group, list] of groups) {
    if (list.length < 2) continue
    const latest = referenceOf(list, prev)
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
    // La version de référence en premier, puis celles qui l'ont déjà rattrapée
    const updated = list.filter((d) => !behind.includes(d)).sort((a, b) => (a === latest ? -1 : b === latest ? 1 : byLang(a, b)))
    const fr = list.find((d) => d.language === 'fr')
    todos.push({
      group,
      title: (fr || latest).title || group,
      kind: latest._type === 'legalPage' ? 'legal' : 'page',
      sourceId: latest._id,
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
export function computeTranslationRows(docs: SanityDoc[], acks: Ack[] = [], now = Date.now(), prev: PrevPublished = {}): TranslationRow[] {
  const todoGroups = new Set(computeTranslationTodos(docs, acks, now, prev).map((t) => t.group))
  const ackAt = new Map(acks.filter((a) => a.group && a.at).map((a) => [a.group as string, a.at as string]))
  const groups = new Map<string, SanityDoc[]>()
  for (const doc of docs) {
    if (!doc.group || !doc.language) continue
    groups.set(doc.group, [...(groups.get(doc.group) || []), doc])
  }
  const rows: TranslationRow[] = []
  for (const [group, list] of groups) {
    const latest = referenceOf(list, prev)
    const latestMs = Date.parse(latest._updatedAt)
    const versions: TranslationRow['versions'] = {}
    for (const d of list) {
      versions[d.language as string] = { id: d._id, type: d._type, language: d.language as string, title: d.title || group, updatedAt: d._updatedAt, studioUrl: studioEditUrl(d._id, d._type) }
    }
    const behind = ORDER.filter((l) => versions[l] && latestMs - Date.parse(versions[l]!.updatedAt) > TRANSLATION_GRACE_MS)
    const recent = ORDER.filter((l) => versions[l] && !behind.includes(l))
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

/** Calcul pur : points « À vérifier » pas encore corrigés, avec les versions de la page à ouvrir dans Studio. */
export function computeTranslationNotes(docs: SanityDoc[], notes: StoredNote[] = []): TranslationNote[] {
  return notes.flatMap((n) => {
    const points = (n.points || []).filter(Boolean)
    if (!n._key || !n.group || n.doneAt || points.length === 0) return []
    const list = docs.filter((d) => d.group === n.group && d.language).sort((a, b) => ORDER.indexOf(a.language || '') - ORDER.indexOf(b.language || ''))
    if (list.length === 0) return []
    return [{
      key: n._key,
      group: n.group,
      title: (list.find((d) => d.language === 'fr') || list[0]).title || n.group,
      points,
      at: n.at,
      versions: list.map((d) => ({ id: d._id, type: d._type, language: d.language as string, title: d.title || (n.group as string), updatedAt: d._updatedAt, studioUrl: studioEditUrl(d._id, d._type) })),
    }]
  })
}

/** Une version telle qu'elle était à une date donnée (historique Sanity). */
export async function historyDocumentAt(id: string, time: string): Promise<{ _updatedAt?: string; [k: string]: unknown } | null> {
  const url = `https://${sanityConfig.projectId}.api.sanity.io/v2021-06-07/data/history/${sanityConfig.dataset}/documents/${encodeURIComponent(id)}?time=${encodeURIComponent(time)}`
  const res = await fetch(url, { headers: { Authorization: `Bearer ${process.env.SANITY_API_WRITE_TOKEN}` }, cache: 'no-store' })
  if (!res.ok) return null
  const json = (await res.json()) as { documents?: { _updatedAt?: string }[] }
  return json.documents?.[0] || null
}

// Publication précédente d'une version : ne change pas tant que la version n'est pas republiée (cache par version)
const prevCache = new Map<string, string | null>()
async function loadPrevPublished(docs: SanityDoc[]): Promise<PrevPublished> {
  if (!process.env.SANITY_API_WRITE_TOKEN) return {}
  const groups = new Map<string, SanityDoc[]>()
  for (const d of docs) if (d.group && d.language) groups.set(d.group, [...(groups.get(d.group) || []), d])
  // Seulement les pages dont les langues ont été publiées à plus d'1 h d'écart
  const needed = [...groups.values()].filter((list) => {
    const ms = list.map((d) => Date.parse(d._updatedAt))
    return list.length > 1 && Math.max(...ms) - Math.min(...ms) > TRANSLATION_GRACE_MS
  }).flat()
  const prev: PrevPublished = {}
  await Promise.all(needed.map(async (d) => {
    const key = `${d._id}@${d._updatedAt}`
    if (!prevCache.has(key)) {
      const before = new Date(Date.parse(d._updatedAt) - 1000).toISOString()
      const old = await historyDocumentAt(d._id, before).catch(() => undefined)
      if (old === undefined) return // erreur passagère : pas mis en cache
      prevCache.set(key, old?._updatedAt || null)
    }
    prev[d._id] = prevCache.get(key)
  }))
  return prev
}

async function loadTranslationData() {
  const { docs, acks, notes } = await sanityTranslationClient().fetch<{ docs: SanityDoc[]; acks: Ack[] | null; notes: StoredNote[] | null }>(QUERY, { ackId: TRANSLATION_CHECK_ID })
  return { docs: docs || [], acks: acks || [], notes: notes || [], prev: await loadPrevPublished(docs || []) }
}

/** Version de référence d'une page (dernière vraie modification), pour l'alignement automatique. */
export async function referenceIdOf(group: string): Promise<string | null> {
  const { docs, prev } = await loadTranslationData()
  const list = docs.filter((d) => d.group === group)
  return list.length ? referenceOf(list, prev)._id : null
}

/** Toutes les pages et leur état (rubrique « Pages à aligner »). En cas d'erreur : null (Sanity injoignable). */
export async function getTranslationOverview(now = Date.now()): Promise<{ todos: TranslationTodo[]; rows: TranslationRow[]; notes: TranslationNote[] } | null> {
  try {
    const { docs, acks, notes, prev } = await loadTranslationData()
    return { todos: computeTranslationTodos(docs, acks, now, prev), rows: computeTranslationRows(docs, acks, now, prev), notes: computeTranslationNotes(docs, notes) }
  } catch {
    return null
  }
}

/** Nombre affiché dans la cloche et le menu : pages à aligner + pages avec un point à vérifier. */
export async function countTranslationsToDo(): Promise<number> {
  const overview = await getTranslationOverview()
  return overview ? overview.todos.length + overview.notes.length : 0
}

/** Pages à aligner, lues dans Sanity. En cas d'erreur (Sanity injoignable) : liste vide, rien n'est bloqué. */
export async function getTranslationTodos(now = Date.now()): Promise<TranslationTodo[]> {
  try {
    const { docs, acks, prev } = await loadTranslationData()
    return computeTranslationTodos(docs, acks, now, prev)
  } catch {
    return []
  }
}
