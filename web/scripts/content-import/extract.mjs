// Étape 1 (une seule fois) : lit les constantes codées en dur et les écrit dans data.json.
// Lancement : node scripts/content-import/extract.mjs (depuis web/, Node 23.6+ pour lire le TypeScript).
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const dir = mkdtempSync(join(tmpdir(), 'anabo-extract-'))
async function load(file, extraExports) {
  const src = readFileSync(join('src/lib', file), 'utf8') + `\nexport { ${extraExports} }\n`
  const out = join(dir, file)
  writeFileSync(out, src)
  return import(pathToFileURL(out).href)
}

const seasons = await load('circuit-seasons.ts', 'CIRCUIT_SEASONS, TITLES, ALL_YEAR')
const parks = await load('mnp-parks.ts', 'CIRCUIT_PARKS, MNP_BASE')
const escapes = await load('short-escapes.ts', 'SHORT_ESCAPES as _E')
const groups = await load('tour-groups.ts', 'CLASSIC_SLUGS as _C')
const soon = await load('coming-soon.ts', 'COMING_SOON_SLUGS as _S')
const curated = await load('anabo-curated-content.ts', 'ANABO_CAROUSEL_ITEMS as _P')
const tourIdeas = readFileSync('src/app/[locale]/tour-ideas/page.tsx', 'utf8')
const intro = tourIdeas.match(/const ESCAPES_INTRO: Record<Locale, string> = (\{[\s\S]*?\n\})/)
if (!intro) throw new Error('ESCAPES_INTRO introuvable')
rmSync(dir, { recursive: true, force: true })

const data = {
  circuitSeasons: seasons.CIRCUIT_SEASONS,
  seasonTexts: seasons.TITLES,
  allYear: seasons.ALL_YEAR,
  mnpBase: parks.MNP_BASE,
  mnpParks: parks.MNP_PARKS,
  circuitParks: parks.CIRCUIT_PARKS,
  shortEscapes: escapes.SHORT_ESCAPES,
  shortEscapesNote: escapes.SHORT_ESCAPES_NOTE,
  escapesIntro: Function(`return ${intro[1]}`)(),
  classicSlugs: groups.CLASSIC_SLUGS,
  groupTitles: groups.GROUP_TITLES,
  comingSoonSlugs: soon.COMING_SOON_SLUGS,
  comingSoonLabel: soon.COMING_SOON_LABEL,
  places: curated.ANABO_CAROUSEL_ITEMS,
  curatedToSanitySlug: curated.CURATED_TO_SANITY_SLUG,
}
writeFileSync('scripts/content-import/data.json', JSON.stringify(data, null, 2) + '\n')
console.log('data.json écrit :', Object.fromEntries(Object.entries(data).map(([k, v]) => [k, Array.isArray(v) ? v.length : typeof v === 'object' ? Object.keys(v).length : v])))
