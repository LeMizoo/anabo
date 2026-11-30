import type { PageModule, TextMediaBlock } from './types'

/** « Jour 3 : Rivière Tsiribihina », « Day 3: … », « Giorno 3: … » */
export const DAY_TITLE = /^\s*(jour|day|giorno)\s*(\d+)\s*(?:[:–—-]\s*)?(.*)$/i
const PROGRAMME_INTRO = /(jour par jour|day[- ]by[- ]day|giorno per giorno)/i

export function sectionId(title: string, index: number) {
  const slug = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `section-${slug || 'content'}-${index + 1}`
}

function isDay(module: PageModule): module is TextMediaBlock {
  return module._type === 'textMediaBlock' && !module.settings?.hidden && DAY_TITLE.test(module.title || '')
}

function withAnchor<T extends PageModule>(module: T, index: number): T {
  if (!('title' in module) || !module.title) return module
  const settings = module.settings || {}
  return { ...module, settings: { ...settings, anchorId: settings.anchorId || sectionId(module.title, index) } }
}

/**
 * Découpe les blocs d'une page circuit : présentation (avant le programme), introduction du programme,
 * jours (« Jour N : … ») et blocs suivants (galerie…). Les blocs reçoivent une ancre pour la navigation.
 */
export function splitCircuitModules(modules: PageModule[]) {
  const anchored = modules.map((module, index) => withAnchor(module, index))
  const firstDay = anchored.findIndex(isDay)
  if (firstDay < 0) return { before: anchored, intro: null, days: [] as TextMediaBlock[], after: [] as PageModule[] }

  let lastDay = firstDay
  anchored.forEach((module, index) => { if (isDay(module)) lastDay = index })

  const previous = anchored[firstDay - 1]
  const intro = previous && previous._type === 'textMediaBlock' && PROGRAMME_INTRO.test(previous.title || '') ? previous : null
  const before = anchored.slice(0, intro ? firstDay - 1 : firstDay)
  const middle = anchored.slice(firstDay, lastDay + 1)
  const days = middle.filter(isDay)
  // Un bloc non « jour » glissé au milieu du programme est rendu après la frise.
  const after = [...middle.filter((module) => !isDay(module)), ...anchored.slice(lastDay + 1)]
  return { before, intro: intro as TextMediaBlock | null, days, after }
}

export function navigableTitle(module: PageModule): { id: string; label: string } | null {
  if (module.settings?.hidden || !module.settings?.anchorId) return null
  if (module._type === 'heroBlock' || module._type === 'ctaBlock' || module._type === 'headingBlock') return null
  if (!('title' in module) || typeof module.title !== 'string' || !module.title) return null
  return { id: module.settings.anchorId, label: module.title }
}

/**
 * Parcours reconstitué à partir des titres des jours (« Jour 2 : Antananarivo – Ankarafantsika »),
 * pour les circuits sans étapes configurées : chaque lieu une fois, dans l'ordre, retour final conservé.
 */
export function stopsFromDays(days: TextMediaBlock[]): string[] {
  const places: string[] = []
  for (const day of days) {
    const label = day.title?.match(DAY_TITLE)?.[3] || ''
    for (const part of label.split(/\s+[–—-]\s+/)) {
      const place = part.trim()
      if (place) places.push(place)
    }
  }
  const seen = new Set<string>()
  const stops = places.filter((place) => {
    const key = place.toLocaleLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  const last = places[places.length - 1]
  if (last && stops.length > 1 && stops[stops.length - 1] !== last && last.toLocaleLowerCase() === stops[0].toLocaleLowerCase()) stops.push(last)
  return stops
}
