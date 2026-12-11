import { readFileSync } from 'node:fs'
import path from 'node:path'
import { Reader, type CountryResponse } from 'mmdb-lib'
import { defaultLocale, locales, type Locale } from '@/lib/i18n'

/**
 * Langue du site selon le pays du visiteur (adresse IP), à sa première visite.
 * Base locale « IP to Country Lite » de DB-IP (CC BY 4.0, https://db-ip.com), lue sur le serveur :
 * l'adresse IP n'est envoyée à aucun service extérieur et n'est pas conservée.
 * Fichier : web/geoip/dbip-country-lite.mmdb (ou GEOIP_DB). Sans fichier : langue du navigateur.
 */

// Pays francophones (France, outre-mer, Afrique francophone, Madagascar et océan Indien…)
const FRENCH = new Set([
  'FR', 'MC', 'MG', 'RE', 'YT', 'KM', 'GP', 'MQ', 'GF', 'PM', 'BL', 'MF', 'PF', 'NC', 'WF',
  'SN', 'CI', 'CM', 'ML', 'BF', 'NE', 'TG', 'BJ', 'GA', 'CG', 'CD', 'GN', 'TD', 'CF', 'DJ', 'BI', 'RW', 'HT',
  'TN', 'MA', 'DZ', 'MR',
])
// Pays italophones
const ITALIAN = new Set(['IT', 'SM', 'VA'])
// Pays plurilingues : la langue du navigateur l'emporte si c'est le français, l'italien ou l'anglais
const MULTILINGUAL: Record<string, Locale> = { CH: 'fr', BE: 'fr', LU: 'fr', CA: 'en', MU: 'fr', SC: 'fr' }

let reader: Reader<CountryResponse> | null | undefined

function getReader() {
  if (reader !== undefined) return reader
  try {
    const file = process.env.GEOIP_DB || path.join(process.cwd(), 'geoip', 'dbip-country-lite.mmdb')
    reader = new Reader<CountryResponse>(readFileSync(file))
  } catch {
    reader = null
  }
  return reader
}

/** Adresse IP du visiteur transmise par le serveur web (Apache / Passenger). */
export function clientIp(headers: Headers): string | null {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const ip = forwarded || headers.get('x-real-ip')?.trim() || ''
  return ip || null
}

/** Code pays (FR, IT, MG…) de l'adresse IP, ou null (adresse locale, base absente, inconnue). */
export function countryForIp(ip: string | null): string | null {
  if (!ip) return null
  try {
    return getReader()?.get(ip.replace(/^::ffff:/, ''))?.country?.iso_code || null
  } catch {
    return null
  }
}

/** Première langue du navigateur parmi celles du site (en-tête Accept-Language). */
export function browserLocale(acceptLanguage: string | null): Locale | null {
  if (!acceptLanguage) return null
  const ranked = acceptLanguage
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().split(';')
      const q = Number(params.find((p) => p.trim().startsWith('q='))?.split('=')[1] ?? 1)
      return { lang: tag.toLowerCase().split('-')[0], q: Number.isFinite(q) ? q : 0 }
    })
    .sort((a, b) => b.q - a.q)
  return (ranked.find((r) => (locales as readonly string[]).includes(r.lang))?.lang as Locale) || null
}

/**
 * Langue choisie pour un visiteur : d'abord son pays (français, italien), sinon la langue de son navigateur,
 * sinon l'anglais. Dans un pays plurilingue (Suisse, Belgique, Canada…), le navigateur départage.
 */
export function localeFor(country: string | null, acceptLanguage: string | null): { locale: Locale; source: 'pays' | 'navigateur' | 'défaut' } {
  const browser = browserLocale(acceptLanguage)
  if (country && MULTILINGUAL[country]) return browser ? { locale: browser, source: 'navigateur' } : { locale: MULTILINGUAL[country], source: 'pays' }
  if (country && FRENCH.has(country)) return { locale: 'fr', source: 'pays' }
  if (country && ITALIAN.has(country)) return { locale: 'it', source: 'pays' }
  if (browser) return { locale: browser, source: 'navigateur' }
  return { locale: defaultLocale, source: 'défaut' }
}
