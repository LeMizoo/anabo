/** Première année de Vonjy dans le tourisme (« depuis 2007 », donnée de ses pages). */
export const TOURISM_SINCE = 2007

/** Année en cours à Madagascar (GMT+3), pour le copyright et l'ancienneté. */
export const madagascarYear = (now = new Date()) => new Date(now.getTime() + 3 * 3_600_000).getUTCFullYear()

const CAREER = /\b\d{1,2}(?=\s*(?:ans de (?:carrière|métier|tourisme)|ans dans le tourisme|ans d[’']expérience|years in tourism|years of experience|anni di (?:carriera|esperienza)|anni nel turismo)(?![\p{L}]))/giu

/**
 * Ancienneté toujours à jour dans les textes de Sanity : « 19 ans de carrière », « 19 years in tourism »,
 * « 19 anni di carriera » deviennent 20 le 1er janvier 2027, sans rien modifier dans Studio. Le reste ne change pas.
 */
export function freshExperience<T>(value: T, now = new Date()): T {
  if (typeof value === 'string') return value.replace(CAREER, String(madagascarYear(now) - TOURISM_SINCE)) as T
  if (Array.isArray(value)) return value.map((item) => freshExperience(item, now)) as T
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, freshExperience(item, now)])) as T
  return value
}
