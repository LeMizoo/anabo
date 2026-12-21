import 'server-only'
import { sanityClient } from '@/lib/sanity'
import { SANITY_TAG } from '@/lib/content'

/**
 * Textes du site (Sanity, document « Textes du site », 21/12/2026) fusionnés avec les fichiers de traduction.
 * Le fichier messages/<langue>.json sert de copie de secours : un champ vide, des repères {…} différents
 * ou Sanity injoignable gardent le texte d'origine, pour ne jamais casser un bouton ni un formulaire.
 */
type Messages = Record<string, Record<string, unknown>>
type Stored = Record<string, Record<string, Record<string, unknown> | undefined> | undefined>

const placeholders = (text: string) => (text.match(/\{[a-zA-Z0-9_]+\}/g) || []).sort().join(' ')
const balanced = (text: string) => (text.match(/\{/g) || []).length === (text.match(/\}/g) || []).length

export async function mergeSiteTexts<T>(source: T, locale: string): Promise<T> {
  const defaults = source as unknown as Messages
  const stored = await sanityClient
    .fetch<Stored | null>(`*[_id == "siteTexts"][0]`, {}, { next: { revalidate: 300, tags: [SANITY_TAG] } })
    .catch(() => null)
  if (!stored) return source
  const merged: Messages = {}
  for (const [section, entries] of Object.entries(defaults)) {
    merged[section] = { ...entries }
    for (const [key, original] of Object.entries(entries)) {
      const value = stored[section]?.[key]?.[locale]
      if (Array.isArray(original)) {
        if (Array.isArray(value) && value.some((v) => typeof v === 'string' && v.trim())) merged[section][key] = value.filter((v) => typeof v === 'string' && v.trim())
        continue
      }
      if (typeof original !== 'string' || typeof value !== 'string' || !value.trim()) continue
      if (placeholders(value) !== placeholders(original) || !balanced(value)) continue
      // Une apostrophe droite juste avant { ou } désactiverait le repère (syntaxe ICU de next-intl) : apostrophe typographique
      merged[section][key] = value.replace(/'(?=[{}])/g, '’')
    }
  }
  return merged as unknown as T
}
