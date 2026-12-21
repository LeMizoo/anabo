// Étape 3 (21/12/2026) : présentation de Vonjy, circuit de l'année, offres, mini-FAQ et avis Tripadvisor en blocs de la page Accueil ; menus et identité légale dans les Paramètres du site.
// Lancement depuis web/ : node scripts/content-import/import-home-menus.mjs [--dry-run]
// Ne remplace rien de ce qui existe déjà : bloc ajouté seulement s'il manque, champs remplis seulement s'ils sont vides.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createClient } from '@sanity/client'
import dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })
const DRY = process.argv.includes('--dry-run')
const client = createClient({ projectId: '74mwtn03', dataset: 'production', apiVersion: '2024-01-01', token: process.env.SANITY_API_WRITE_TOKEN, useCdn: false, perspective: 'raw' })
const SETTINGS = '1cf9094f-5e48-42d8-83c7-e94336d75355'
const key = (seed) => createHash('sha1').update(seed).digest('hex').slice(0, 12)

// Valeurs actuelles du code (web/src/lib/menus.ts et web/src/lib/contact.ts).
const { DEFAULT_MENUS, MENU_PATHS } = await import('../../src/lib/menus.ts')
const LEGAL_IDENTITY = {
  name: 'ANABO Roadtrip Madagascar',
  legalName: 'Société Individuelle',
  activity: 'Location de véhicules avec chauffeur-guide et organisation de circuits touristiques à Madagascar.',
  commercialDescription: 'Madagascar Car Rental with Driver-Guide - Malagasy Company',
  address: 'Itaosy Antananarivo 102 - Madagascar',
  phone: '+261 34 14 914 54',
  email: 'contact@anabo.mg',
  mainDomain: 'https://anabo.mg',
  website: 'https://roadtrip.anabo.mg',
  domainAlias: 'https://madagascar-roadtrip.anabo.mg',
  nif: '2000644400',
  stat: '11 2011 0 06 705',
  host: 'Simafri (Madagascar)',
}

// Textes d'origine du site (messages/*.json), pour que chaque champ montre dans Studio ce qui s'affiche.
const MESSAGES = {}
for (const lang of ['fr', 'en', 'it']) {
  const home = JSON.parse(readFileSync(`messages/${lang}.json`, 'utf8')).home
  MESSAGES[lang] = { heroBadge: home.vonjyBadge, photoAlt: home.vonjyPhotoAlt, eyebrow: home.vonjyEyebrow, title: home.vonjyPresentationTitle, text: home.vonjyPresentationText, highlight1: home.localGuideHighlight, highlight2: home.allInOneHighlight, linkLabel: home.vonjyAboutLink }
}

const settings = await client.fetch('*[_id in [$id, "drafts." + $id]]{_id, homeIntro, menus, legalIdentity}', { id: SETTINGS })
const intro = settings.find((s) => s._id === SETTINGS)?.homeIntro || {}
const tx = client.transaction()

// 1. Menus et identité légale (Paramètres du site, version publiée et brouillon).
for (const doc of settings) {
  const set = {}
  for (const kind of ['header', 'footer', 'legal']) {
    if (doc.menus?.[kind]?.length) continue
    set[`menus.${kind}`] = DEFAULT_MENUS[kind].map((item) => ({
      _type: 'menuLink',
      _key: key(`${kind}${item.href}`),
      href: item.href,
      label: { ...MENU_PATHS[item.href] },
      hidden: false,
    }))
  }
  for (const [field, value] of Object.entries(LEGAL_IDENTITY)) if (!doc.legalIdentity?.[field]) set[`legalIdentity.${field}`] = value
  console.log(doc._id, ':', Object.keys(set).length, 'champs remplis')
  if (Object.keys(set).length) tx.patch(doc._id, (p) => p.setIfMissing({ menus: {}, legalIdentity: {} }).set(set))
}

// 2. Bloc « Présentation de Vonjy » juste après le hero de chaque page Accueil, badge dans le hero.
const homes = await client.fetch('*[_type == "page" && pageType == "home"]{_id, language, modules[]{_key, _type, badge}}')
for (const home of homes) {
  const texts = { ...MESSAGES[home.language], ...Object.fromEntries(Object.entries(intro[home.language] || {}).filter(([, v]) => v)) }
  const hero = home.modules?.find((m) => m._type === 'heroBlock')
  const has = home.modules?.some((m) => m._type === 'vonjyIntroBlock')
  const block = {
    _type: 'vonjyIntroBlock',
    _key: key(`vonjy-${home.language}`),
    ...(intro.photo?.asset?._ref ? { photo: { _type: 'image', asset: { _type: 'reference', _ref: intro.photo.asset._ref }, ...(intro.photo.hotspot ? { hotspot: intro.photo.hotspot } : {}), ...(intro.photo.crop ? { crop: intro.photo.crop } : {}) } } : {}),
    ...Object.fromEntries(['photoAlt', 'eyebrow', 'title', 'text', 'highlight1', 'highlight2', 'profileLinkLabel', 'linkLabel'].filter((f) => texts[f]).map((f) => [f, texts[f]])),
  }
  console.log(home._id, home.language, has ? 'bloc déjà là' : `bloc ajouté (${Object.keys(block).length - 2} champs, photo ${block.photo ? 'Sanity' : 'du site'})`, hero && !hero.badge && texts.heroBadge ? `badge « ${texts.heroBadge} »` : 'badge inchangé')
  // Circuit de l'année et offres du moment : même place qu'avant (sous la présentation), mais déplaçables.
  const extra = []
  if (!home.modules?.some((m) => m._type === 'circuitOfYearBlock')) extra.push({ _type: 'circuitOfYearBlock', _key: key(`coy-${home.language}`) })
  if (!home.modules?.some((m) => m._type === 'promotionsBlock')) extra.push({ _type: 'promotionsBlock', _key: key(`promo-${home.language}`), limit: 3 })
  // Mini-FAQ puis avis Tripadvisor : à la fin, comme avant, mais déplaçables.
  const tail = []
  if (!home.modules?.some((m) => m._type === 'homeFaqBlock')) tail.push({ _type: 'homeFaqBlock', _key: key(`faq-${home.language}`) })
  if (!home.modules?.some((m) => m._type === 'tripadvisorBlock')) tail.push({ _type: 'tripadvisorBlock', _key: key(`ta-${home.language}`) })
  console.log('   + blocs', [...extra, ...tail].map((b) => b._type).join(', ') || 'aucun')
  // Une insertion par patch : Sanity ne garde qu'une opération « insert » par patch.
  if (tail.length) tx.patch(home._id, (p) => p.setIfMissing({ modules: [] }).append('modules', tail))
  tx.patch(home._id, (p) => {
    let q = p
    if (!has && hero) q = q.insert('after', `modules[_key=="${hero._key}"]`, [block, ...extra])
    else if (extra.length && hero) q = q.insert('after', `modules[_key=="${has ? home.modules.find((m) => m._type === 'vonjyIntroBlock')._key : hero._key}"]`, extra)
    if (hero && !hero.badge && texts.heroBadge) q = q.set({ [`modules[_key=="${hero._key}"].badge`]: texts.heroBadge })
    return q
  })
}

// 3. Préférences cookies (pages juridiques) : les avis Tripadvisor ne demandent plus d'accord (choix du 21/12/2026).
const COOKIE_TEXT = {
  fr: 'Avis Tripadvisor : le bloc d’avis (widget Jotform) s’affiche pour tous les visiteurs ; Jotform et Tripadvisor peuvent déposer leurs propres cookies.',
  en: 'Tripadvisor reviews: the reviews block (Jotform widget) is shown to all visitors; Jotform and Tripadvisor may set their own cookies.',
  it: 'Recensioni Tripadvisor: il blocco delle recensioni (widget Jotform) è visibile a tutti i visitatori; Jotform e Tripadvisor possono impostare i propri cookie.',
}
const cookiePages = await client.fetch('*[_type == "legalPage" && key == "cookie-preferences"]{_id, language, sections[]{_key, body[]{_key, children[]{_key, text}}}}')
for (const page of cookiePages) for (const section of page.sections || []) for (const block of section.body || []) for (const child of block.children || []) {
  if (!/(cochez cette case|tick this box|selezionate questa casella)/.test(child.text) || !/Tripadvisor/.test(child.text)) continue
  console.log(page._id, ': texte Tripadvisor mis à jour')
  tx.patch(page._id, (p) => p.set({ [`sections[_key=="${section._key}"].body[_key=="${block._key}"].children[_key=="${child._key}"].text`]: COOKIE_TEXT[page.language] }))
}

if (DRY) {
  console.log('--dry-run : rien n’a été écrit.')
} else {
  await tx.commit()
  console.log('Importé.')
}
