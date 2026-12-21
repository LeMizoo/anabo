// Étape 2 bis (21/12/2026) : data-legal.json → Sanity (pages juridiques en Portable Text + profil du chauffeur-guide).
// Lancement depuis web/ : node scripts/content-import/import-legal.mjs [--dry-run] [--force]
// Sans --force, un document déjà présent n'est pas touché (createIfNotExists) : les retouches faites dans Studio sont gardées.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { createClient } from '@sanity/client'
import dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })
const DRY = process.argv.includes('--dry-run')
const FORCE = process.argv.includes('--force')
const data = JSON.parse(readFileSync('scripts/content-import/data-legal.json', 'utf8'))
const client = createClient({ projectId: '74mwtn03', dataset: 'production', apiVersion: '2024-01-01', token: process.env.SANITY_API_WRITE_TOKEN, useCdn: false })

// Clés stables (même contenu → même clé), pour des imports répétables.
let counter = 0
const key = (seed) => createHash('sha1').update(`${seed}-${counter++}`).digest('hex').slice(0, 12)

const span = (text, marks = []) => ({ _type: 'span', _key: key(text), text, marks })
const block = (children, { style = 'normal', listItem, markDefs = [] } = {}) => ({
  _type: 'block',
  _key: key(JSON.stringify(children)),
  style,
  markDefs,
  children: typeof children === 'string' ? [span(children)] : children,
  ...(listItem ? { listItem, level: 1 } : {}),
})
const para = (text, style) => block(text, { style })
const labelled = ([label, text], listItem) => block([span(label, ['strong']), span(` ${text}`)], { listItem })
const section = (title, body, extra = {}) => ({ _type: 'legalSection', _key: key(title), title, body, companyIdentity: false, showWhen: 'always', tone: 'card', ...extra })

const docs = []

// Vouvoiement en italien (« voi ») corrigé au passage dans tous les textes.
const IT_FIXES = [
  ['viaggi direttamente con me', 'viaggiate direttamente con me'],
  ['Ti restano ancora alcuni giorni?', 'Vi restano ancora alcuni giorni?'],
  ['Ti permette di', 'Vi permette di'],
  ['Ti impegni a', 'Vi impegnate a'],
  ['se selezioni questa casella', 'se selezionate questa casella'],
  ['Proponi l’installazione', 'Proposta di installazione'],
]
const fixIt = (value) => {
  let json = JSON.stringify(value)
  for (const [from, to] of IT_FIXES) json = json.split(from).join(to)
  return JSON.parse(json)
}
for (const byLang of Object.values(data.legalPages)) byLang.it = fixIt(byLang.it)
data.cancellation.it = fixIt(data.cancellation.it)
data.profile.it = fixIt(data.profile.it)

// Pages juridiques simples : paragraphes puis liste à puces.
for (const [pageKey, byLang] of Object.entries(data.legalPages)) {
  for (const [lang, page] of Object.entries(byLang)) {
    docs.push({
      _id: `legalPage-${pageKey}-${lang}`,
      _type: 'legalPage',
      key: pageKey,
      language: lang,
      title: page.title,
      description: page.description,
      intro: page.intro,
      updated: page.updated,
      sections: page.sections.map((s) =>
        section(s.title, [...s.paragraphs.map((p) => para(p)), ...s.items.map((i) => block(i, { listItem: 'bullet' }))], { companyIdentity: s.identity }),
      ),
    })
  }
}

// Annulation et remboursement.
for (const [lang, c] of Object.entries(data.cancellation)) {
  const lawLinks = [{ _type: 'link', _key: 'lex', href: c.lexUrl }, { _type: 'link', _key: 'decree', href: c.decreeUrl }]
  docs.push({
    _id: `legalPage-cancellation-${lang}`,
    _type: 'legalPage',
    key: 'cancellation',
    language: lang,
    title: c.title,
    description: c.description,
    intro: c.intro,
    updated: c.footer,
    emailSubject: c.mailSubject,
    sections: [
      section(c.depositTitle, [para(c.deposit), para(c.depositHow), para(c.depositFinal)], { showWhen: 'deposit' }),
      section(c.delaysTitle, [...c.delays.map((d) => labelled(d, 'number')), para(c.noFlatFee, 'small')]),
      section(c.modTitle, [...c.mod.map((d) => labelled(d, 'bullet')), para(c.modNote, 'small')], { anchor: 'modification' }),
      section(c.earlyTitle, [para(c.early)]),
      section(c.traceTitle, c.trace.map((t) => para(t))),
      section(c.howTitle, [para(c.how)]),
      section(c.refundTitle, c.refund.map((t) => para(t))),
      section(c.lawTitle, [
        para(c.law),
        block([span(`${c.refs} `), span(c.lawLink, ['lex']), span(' ; '), span(c.decreeLink, ['decree']), span('.')], { markDefs: lawLinks }),
      ], { tone: 'note' }),
    ],
  })
}

// Profil du chauffeur-guide.
const profile = { _id: 'driverProfile', _type: 'driverProfile' }
for (const [lang, p] of Object.entries(data.profile)) {
  const t = p
  profile[lang] = {
    ...t,
    facts: t.facts.map(({ link, ...f }) => ({ _key: key(f.label), ...f, ...(link ? { linkText: link.text, linkUrl: link.href } : {}) })),
    why: t.why.map((w) => ({ _key: key(w.title), ...w })),
  }
}
docs.push(profile)

const itLeft = JSON.stringify(docs.filter((d) => d.language === 'it' || d._type === 'driverProfile').map((d) => d.it || d)).match(/\b(ti|tu|tuo|tua|tuoi|selezioni|proponi|viaggi direttamente)\b/gi)
console.log(`${docs.length} documents (${docs.filter((d) => d._type === 'legalPage').length} pages juridiques + profil)`, itLeft ? `⚠ IT : ${itLeft}` : 'IT : vouvoiement OK')
if (DRY) {
  console.log(JSON.stringify(docs.find((d) => d._id === 'legalPage-cancellation-fr').sections[1], null, 1).slice(0, 1200))
  process.exit(0)
}
let tx = client.transaction()
for (const doc of docs) tx = FORCE ? tx.createOrReplace(doc) : tx.createIfNotExists(doc)
await tx.commit()
console.log(FORCE ? 'Importé (remplacé).' : 'Importé (documents existants gardés).')
