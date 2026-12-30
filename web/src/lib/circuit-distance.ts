import { createClient } from 'next-sanity'
import { sanityConfig } from '@/lib/sanity'

/**
 * Distance d'un circuit, saisie dans l'Admin (Parc et chauffeurs > Durées et distances) et enregistrée dans Sanity :
 * - champ `totalDistanceKm` de la version française (utilisé pour le carburant des devis) ;
 * - chiffres écrits dans les textes FR/EN/IT, mis à jour s'ils suivent un format reconnu :
 *   une puce « 1700 km » seule, ou la ligne « Distance estimative : environ … km (…) » des nouveaux circuits.
 * L'écriture demande SANITY_API_WRITE_TOKEN dans le .env du serveur.
 */

type Span = { _key: string; _type: string; text?: string; marks?: string[] }
type Block = { _key: string; _type: string; children?: Span[]; [key: string]: unknown }
type Module = { _key: string; _type: string; title?: string; content?: Block[]; [key: string]: unknown }
type CircuitDoc = { _id: string; language?: string; title?: string; totalDistanceKm?: number | null; modules?: Module[] }

export type DistanceMention = { language: string; section: string; text: string }
export type CircuitDistanceInfo = { totalDistanceKm: number | null; mentions: DistanceMention[] }

const DAY_TITLE = /^\s*(jour|day|giorno)\s*\d+/i
const BARE_KM = /^\s*(\d[\d\s.,  ]*)\s?km\s*$/i
const ESTIMATE_LABEL = /^\s*(Distance estimative|Estimated distance|Distanza stimata|Distance|Distanza)\s*:/i

const blockText = (block: Block) => (block.children || []).map((span) => span.text || '').join('')

export function hasSanityWriteToken() {
  return Boolean(process.env.SANITY_API_WRITE_TOKEN)
}

function client(write = false) {
  return createClient({
    ...sanityConfig,
    useCdn: false,
    // Lecture : contenu public, ou clé d’écriture si présente (le jeton de lecture n’est pas nécessaire).
    token: write ? process.env.SANITY_API_WRITE_TOKEN : process.env.SANITY_API_WRITE_TOKEN || undefined,
  })
}

async function circuitDocs(slug: string, write = false) {
  return client(write).fetch<CircuitDoc[]>(
    `*[_type == "page" && pageType == "circuit" && (translationGroup == $slug || slug.current == $slug) && !(_id in path("drafts.**"))]{ _id, language, title, totalDistanceKm, modules }`,
    { slug },
  )
}

function isMention(block: Block) {
  if (block._type !== 'block') return false
  const text = blockText(block)
  return BARE_KM.test(text) || (ESTIMATE_LABEL.test(text) && /km/i.test(text))
}

/** Distance actuelle (champ Sanity) et chiffres écrits dans les textes, pour l'Admin. */
export async function getCircuitDistanceInfo(slug: string): Promise<CircuitDistanceInfo> {
  const docs = await circuitDocs(slug)
  const fr = docs.find((doc) => doc.language === 'fr')
  const mentions: DistanceMention[] = []
  for (const doc of docs) {
    for (const mod of doc.modules || []) {
      if (DAY_TITLE.test(mod.title || '')) continue
      for (const block of mod.content || []) {
        if (isMention(block)) mentions.push({ language: doc.language || '?', section: mod.title || '', text: blockText(block) })
      }
    }
  }
  mentions.sort((a, b) => ['fr', 'en', 'it'].indexOf(a.language) - ['fr', 'en', 'it'].indexOf(b.language))
  return { totalDistanceKm: fr?.totalDistanceKm ?? null, mentions }
}

function formatKm(km: number, language: string, plain: boolean) {
  if (plain) return String(km)
  return km.toLocaleString(language === 'en' ? 'en-GB' : language === 'it' ? 'it-IT' : 'fr-FR', { useGrouping: 'always' } as Intl.NumberFormatOptions).replace(/[  ]/g, ' ')
}

function rewriteBlock(block: Block, km: number, language: string): Block | null {
  const text = blockText(block)
  const children = block.children || []
  const bare = text.match(BARE_KM)
  if (bare) {
    const plain = !/[\s.,  ]/.test(bare[1].trim())
    const value = `${formatKm(km, language, plain)} km`
    if (text.trim() === value) return null
    return { ...block, children: [{ ...children[0], text: value }] }
  }
  if (ESTIMATE_LABEL.test(text) && /km/i.test(text)) {
    const label = language === 'en' ? 'Distance: ' : language === 'it' ? 'Distanza: ' : 'Distance : '
    const value = `${language === 'en' ? 'about' : language === 'it' ? 'circa' : 'environ'} ${formatKm(km, language, false)} km`
    if (text === label + value) return null
    const first = children[0]
    const second = children[1] || { _key: `${first._key}v`, _type: 'span', marks: [] }
    return { ...block, children: [{ ...first, text: label }, { ...second, text: value, marks: [] }] }
  }
  return null
}

/**
 * Enregistre la distance dans Sanity. Retourne le nombre de textes mis à jour.
 * `updateTexts` : remplace aussi les chiffres écrits (FR/EN/IT) dans les formats reconnus.
 */
export async function saveCircuitDistanceToSanity(slug: string, km: number, updateTexts: boolean) {
  if (!hasSanityWriteToken()) throw new Error('Clé d’écriture Sanity absente du serveur (SANITY_API_WRITE_TOKEN).')
  const docs = await circuitDocs(slug, true)
  const fr = docs.find((doc) => doc.language === 'fr')
  if (!fr) throw new Error('Version française du circuit introuvable dans Sanity.')
  const tx = client(true).transaction()
  tx.patch(fr._id, (patch) => patch.set({ totalDistanceKm: km }))
  let textsUpdated = 0
  if (updateTexts) {
    for (const doc of docs) {
      const language = doc.language || 'fr'
      let changed = false
      const modules = (doc.modules || []).map((mod) => {
        if (DAY_TITLE.test(mod.title || '') || !mod.content) return mod
        const content = mod.content.map((block) => {
          if (!isMention(block)) return block
          const next = rewriteBlock(block, km, language)
          if (!next) return block
          changed = true
          textsUpdated++
          return next
        })
        return { ...mod, content }
      })
      if (changed) tx.patch(doc._id, (patch) => patch.set({ modules }))
    }
  }
  await tx.commit()
  return { textsUpdated }
}
