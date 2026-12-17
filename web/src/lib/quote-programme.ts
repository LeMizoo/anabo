import { prisma } from '@/lib/prisma'
import { sanityClient } from '@/lib/sanity'
import { DAY_TITLE } from '@/lib/circuit-layout'

/**
 * Programme personnalisé d'une demande : une liste de jours choisis par l'équipe, en partant du programme
 * d'un ou plusieurs circuits (Sanity), puis retouchés (lieux, texte, ordre). Sert au PDF « Programme personnalisé ».
 */
import { PROGRAMME_LIMITS, type ProgrammeDay } from '@/lib/quote-programme-shared'
export { PROGRAMME_LIMITS, type ProgrammeDay }

export type QuoteProgrammeData = {
  title: string | null
  intro: string | null
  days: ProgrammeDay[]
  sharedWithClient: boolean
  updatedAt: Date | null
  updatedBy: string | null
  /** Jours demandés par le client, saisis par l'équipe (« Honorer la demande ») */
  requestedDays: number | null
  /** Points cochés par l'équipe dans « Honorer la demande » (intérêts, offre, message) */
  checks: Record<string, boolean>
}

const clip = (value: unknown, max: number) => String(value ?? '').replace(/\r\n/g, '\n').trim().slice(0, max)

/**
 * Colonne `days` de QuoteProgramme : la liste des jours (ancien format) ou un objet
 * { v: 2, days, requestedDays, checks } (sans migration de la table).
 */
export type ProgrammeStore = { days: ProgrammeDay[]; requestedDays: number | null; checks: Record<string, boolean> }

export function parseProgrammeStore(raw: string | null | undefined): ProgrammeStore {
  let value: unknown
  try {
    value = JSON.parse(raw || '[]')
  } catch {
    value = []
  }
  if (Array.isArray(value)) return { days: parseProgrammeDays(value), requestedDays: null, checks: {} }
  const obj = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
  const n = Number(obj.requestedDays)
  const checks: Record<string, boolean> = {}
  if (obj.checks && typeof obj.checks === 'object') for (const [k, v] of Object.entries(obj.checks as Record<string, unknown>)) if (/^[a-z]{1,20}$/.test(k)) checks[k] = v === true
  return { days: parseProgrammeDays(obj.days), requestedDays: Number.isInteger(n) && n >= 1 && n <= 90 ? n : null, checks }
}

export function serializeProgrammeStore(store: ProgrammeStore) {
  return JSON.stringify({ v: 2, days: store.days, requestedDays: store.requestedDays, checks: store.checks })
}

/** Jours lus d'un JSON (formulaire) ou d'une liste : nettoyés, bornés, jours vides retirés. */
export function parseProgrammeDays(raw: unknown): ProgrammeDay[] {
  let rows: unknown = raw
  if (typeof raw === 'string' || raw == null) {
    try {
      rows = JSON.parse((raw as string | null) || '[]')
    } catch {
      return []
    }
  }
  if (!Array.isArray(rows)) return []
  return rows
    .slice(0, PROGRAMME_LIMITS.days)
    .map((r) => {
      const row = (r && typeof r === 'object' ? r : {}) as Record<string, unknown>
      const circuit = clip(row.circuit, 191)
      return { place: clip(row.place, PROGRAMME_LIMITS.place), text: clip(row.text, PROGRAMME_LIMITS.text), circuit: /^[a-z0-9-]+$/.test(circuit) ? circuit : null }
    })
    .filter((d) => d.place || d.text)
}

/**
 * Programme enregistré d'une demande. `missing: true` si la table n'existe pas encore
 * (script 0028 pas lancé) : l'Admin l'indique au lieu d'échouer.
 */
export async function loadQuoteProgramme(quoteId: string): Promise<{ programme: QuoteProgrammeData | null; missing: boolean }> {
  try {
    const row = await prisma.quoteProgramme.findUnique({ where: { quoteId } })
    if (!row) return { programme: null, missing: false }
    return {
      programme: (() => {
        const store = parseProgrammeStore(row.days)
        return { title: row.title, intro: row.intro, days: store.days, sharedWithClient: row.sharedWithClient, updatedAt: row.updatedAt, updatedBy: row.updatedBy, requestedDays: store.requestedDays, checks: store.checks }
      })(),
      missing: false,
    }
  } catch (error) {
    console.warn('[programme] Table QuoteProgramme indisponible (script 0028 ?) :', error instanceof Error ? error.message : error)
    return { programme: null, missing: true }
  }
}

const DAYS_QUERY = `*[_type == "page" && pageType == "circuit" && slug.current == $slug && language == $lang && !(_id in path("drafts.**"))][0]{
  "blocks": modules[_type == "textMediaBlock"]{ title, "text": pt::text(content), "hidden": settings.hidden }
}`

/** Jours du programme d'un circuit dans une langue (titres « Jour N : … » de Sanity), prêts à être retouchés. */
export async function circuitProgrammeDays(slug: string, lang: string): Promise<ProgrammeDay[]> {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return []
  const language = lang === 'en' || lang === 'it' ? lang : 'fr'
  const page = await sanityClient.fetch<{ blocks: { title: string | null; text: string | null; hidden: boolean | null }[] } | null>(
    DAYS_QUERY, { slug, lang: language }, { cache: 'no-store' },
  )
  return (page?.blocks || [])
    .filter((b) => !b.hidden && DAY_TITLE.test(b.title || ''))
    .map((b) => ({
      place: clip(b.title?.match(DAY_TITLE)?.[3], PROGRAMME_LIMITS.place),
      text: clip(b.text, PROGRAMME_LIMITS.text),
      circuit: slug,
    }))
}
