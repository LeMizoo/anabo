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
}

const clip = (value: unknown, max: number) => String(value ?? '').replace(/\r\n/g, '\n').trim().slice(0, max)

/** Jours lus d'un JSON (formulaire ou base) : nettoyés, bornés, jours vides retirés. */
export function parseProgrammeDays(raw: string | null | undefined): ProgrammeDay[] {
  let rows: unknown
  try {
    rows = JSON.parse(raw || '[]')
  } catch {
    return []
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
      programme: { title: row.title, intro: row.intro, days: parseProgrammeDays(row.days), sharedWithClient: row.sharedWithClient, updatedAt: row.updatedAt, updatedBy: row.updatedBy },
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
