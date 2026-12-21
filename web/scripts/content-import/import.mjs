// Étape 2 : envoie data.json dans Sanity (fiches circuit, parcs MNP, escapades, lieux, textes des circuits).
// Lancement depuis web/ : node scripts/content-import/import.mjs [--dry-run] [--force]
//   par défaut : crée seulement ce qui manque (ne touche jamais une fiche déjà modifiée dans Studio) ;
//   --force    : remplace les fiches par le contenu de data.json ;
//   --dry-run  : affiche ce qui serait envoyé, sans rien écrire.
import nextEnv from '@next/env'
import { createClient } from '@sanity/client'
import { createReadStream, readFileSync } from 'node:fs'
import { basename } from 'node:path'

nextEnv.loadEnvConfig(process.cwd())
const DRY = process.argv.includes('--dry-run')
const FORCE = process.argv.includes('--force')
const token = process.env.SANITY_API_WRITE_TOKEN
if (!token && !DRY) throw new Error('SANITY_API_WRITE_TOKEN manquant dans web/.env.local')

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET,
  apiVersion: '2024-10-06',
  useCdn: false,
  token,
})
const data = JSON.parse(readFileSync(new URL('./data.json', import.meta.url), 'utf8'))
const key = (i) => `k${i}`
const loc = (v) => (v ? { fr: v.fr, en: v.en, it: v.it } : undefined)
// Pas de point dans l'identifiant : Sanity rendrait le document privé (invisible pour le site).
const id = (type, name) => `${type}-${name.replace(/[^a-zA-Z0-9_-]/g, '-')}`

const existing = new Set(await client.fetch(`*[_type in ["circuitInfo","mnpPark","shortEscape","place","circuitTexts"]]._id`))
const circuits = await client.fetch(
  `*[_type == "page" && pageType == "circuit" && language == "fr" && !(_id in path("drafts.**"))]{ "slug": slug.current, title } | order(title asc)`,
)
if (!circuits.length) throw new Error('Aucune page circuit trouvée dans Sanity')

const docs = []

// Parcs MNP
for (const [k, p] of Object.entries(data.mnpParks)) {
  docs.push({ _id: id('mnpPark', k), _type: 'mnpPark', name: p.name, url: `${data.mnpBase}${p.slug}/`, areaHa: p.areaHa, lemurs: p.lemurs, birds: p.birds, unesco: p.unesco ?? false })
}

// Fiches circuit
for (const c of circuits) {
  const season = data.circuitSeasons[c.slug]
  const classicIndex = data.classicSlugs.indexOf(c.slug)
  const soonIndex = data.comingSoonSlugs.indexOf(c.slug)
  docs.push({
    _id: id('circuitInfo', c.slug),
    _type: 'circuitInfo',
    name: c.title,
    slug: c.slug,
    group: classicIndex >= 0 ? 'classic' : 'beyond',
    order: classicIndex >= 0 ? classicIndex + 1 : soonIndex >= 0 ? soonIndex + 1 : undefined,
    comingSoon: soonIndex >= 0,
    season: season ? { marks: season.marks, label: loc(season.label), why: loc(season.why) } : { marks: 'YEAR' },
    parks: (data.circuitParks[c.slug] ?? []).map((k, i) => ({ _key: key(i), _type: 'reference', _ref: id('mnpPark', k) })),
  })
}
const unknown = Object.keys(data.circuitSeasons).filter((s) => !circuits.some((c) => c.slug === s))
if (unknown.length) console.warn('Saisons sans page circuit (ignorées) :', unknown)

// Escapades
data.shortEscapes.forEach((e, i) => {
  docs.push({
    _id: id('shortEscape', e.id),
    _type: 'shortEscape',
    title: loc(e.title),
    when: loc(e.when),
    length: loc(e.length),
    summary: loc(e.summary),
    days: e.days.map((d, j) => ({ _key: key(j), _type: 'localizedText', ...loc(d) })),
    note: loc(e.note),
    order: i + 1,
    active: true,
  })
})

// Textes des circuits (un seul document)
docs.push({
  _id: 'circuitTexts',
  _type: 'circuitTexts',
  seasonTitle: { fr: data.seasonTexts.fr.title, en: data.seasonTexts.en.title, it: data.seasonTexts.it.title },
  seasonNote: { fr: data.seasonTexts.fr.note, en: data.seasonTexts.en.note, it: data.seasonTexts.it.note },
  allYearLabel: loc(data.allYear),
  comingSoonLabel: loc(data.comingSoonLabel),
  groupTitles: data.groupTitles,
  escapesIntro: loc(data.escapesIntro),
  escapesNote: loc(data.shortEscapesNote),
})

// Lieux du carrousel (photo envoyée dans Sanity depuis web/public)
const placeDocs = data.places.map((p, i) => ({
  _id: id('place', p.id),
  _type: 'place',
  name: loc(p.name),
  specialty: loc(p.specialty),
  categories: [p.category, ...(p.alsoCategories ?? [])],
  townOrArea: p.location.townOrArea,
  region: p.location.region,
  address: loc(p.location.address),
  circuits: [...new Set(p.circuitSlugs.map((s) => data.curatedToSanitySlug[s] ?? s))],
  order: i + 1,
  active: p.active !== false,
  _imagePath: p.media.imageUrl,
  _imageAlt: loc(p.media.alt),
}))

const toWrite = [...docs, ...placeDocs].filter((d) => FORCE || !existing.has(d._id))
console.log(`${docs.length + placeDocs.length} fiches préparées, ${toWrite.length} à écrire${FORCE ? ' (--force)' : ''}${DRY ? ' (essai, rien n’est écrit)' : ''}.`)
if (DRY) {
  for (const d of toWrite) console.log(' -', d._id)
  process.exit(0)
}

const tx = client.transaction()
for (const d of toWrite) {
  const { _imagePath, _imageAlt, ...doc } = d
  if (_imagePath) {
    const file = `public${_imagePath}`
    const asset = await client.assets.upload('image', createReadStream(file), { filename: basename(file) })
    doc.image = { _type: 'image', asset: { _type: 'reference', _ref: asset._id }, alt: _imageAlt }
  }
  for (const k of Object.keys(doc)) if (doc[k] === undefined) delete doc[k]
  FORCE ? tx.createOrReplace(doc) : tx.createIfNotExists(doc)
}
const res = await tx.commit()
console.log(`Terminé : ${res.results.length} fiches écrites.`)
