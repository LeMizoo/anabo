// Étape 1 bis (une seule fois, 21/12/2026) : pages juridiques, annulation et profil du chauffeur-guide → data-legal.json.
// Lancement depuis web/ : node scripts/content-import/extract-legal.mjs (Node 23.6+).
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const dir = mkdtempSync(join(tmpdir(), 'anabo-legal-'))
writeFileSync(join(dir, 'contact.ts'), readFileSync('src/lib/contact.ts', 'utf8'))
const legalSrc = readFileSync('src/lib/legal-pages.ts', 'utf8').replace("from '@/lib/contact'", "from './contact.ts'") + '\nexport { CONTENT, IDENTITY, PHONE }\n'
writeFileSync(join(dir, 'legal.ts'), legalSrc)
const legal = await import(pathToFileURL(join(dir, 'legal.ts')).href)
const { LEGAL_IDENTITY: ID } = await import(pathToFileURL(join(dir, 'contact.ts')).href)
rmSync(dir, { recursive: true, force: true })

// Coordonnées de l'entreprise remplacées par des repères : elles restent tirées du code (lib/contact.ts).
const tokens = (text) => text.split(ID.email).join('{email}').split(legal.PHONE).join('{companyPhone}')

const legalPages = {}
for (const [key, byLang] of Object.entries(legal.CONTENT)) {
  legalPages[key] = {}
  for (const [lang, page] of Object.entries(byLang)) {
    legalPages[key][lang] = {
      title: page.title,
      description: page.description,
      intro: tokens(page.intro),
      updated: page.updated,
      sections: page.sections.map((s) => {
        const identity = s.items === legal.IDENTITY[lang]
        return { title: s.title, paragraphs: s.paragraphs.map(tokens), items: identity ? [] : (s.items || []).map(tokens), identity }
      }),
    }
  }
}

// Annulation : bloc CONTENT de la page (TSX), fonctions appelées avec des repères.
const annSrc = readFileSync('src/app/[locale]/annulation/page.tsx', 'utf8').replace(/\r\n/g, '\n')
const block = annSrc.match(/const CONTENT: Record<Locale, Content> = (\{[\s\S]*?\n\})\n/)[1]
  .replace(/how: \(email\) => <>([\s\S]*?)<\/>,/g, (_, inner) => `how: \`${inner.replace(/`/g, '\\`')}\`,`)
const LEX = annSrc.match(/const LEX = '([^']+)'/)[1]
const DECREE = annSrc.match(/const DECREE = '([^']+)'/)[1]
const ann = Function(`return ${block}`)()
const cancellation = {}
for (const [lang, c] of Object.entries(ann)) {
  cancellation[lang] = {
    ...c,
    deposit: c.deposit('{deposit}'),
    depositHow: c.depositHow('{method}', '{phone}{holder}', null),
    how: c.how.replace(/\s+/g, ' ').trim(),
    lexUrl: LEX,
    decreeUrl: DECREE,
  }
}

// Profil du chauffeur-guide : bloc COPY de la page.
const cgSrc = readFileSync('src/app/[locale]/chauffeur-guide/page.tsx', 'utf8').replace(/\r\n/g, '\n')
const INTH_NAME = cgSrc.match(/const INTH_NAME = '([^']+)'/)[1]
const INTH_URL = cgSrc.match(/const INTH_URL = '([^']+)'/)[1]
const copyBlock = cgSrc.match(/const COPY = (\{[\s\S]*?\n\})\n/)[1].replace(/\(avg: string, count: number\)/g, '(avg, count)')
const copy = Function('INTH_NAME', 'INTH_URL', `return ${copyBlock}`)(INTH_NAME, INTH_URL)
const profile = {}
for (const [lang, c] of Object.entries(copy)) profile[lang] = { ...c, reviewsSummary: c.reviewsSummary('{avg}', '{count}') }

writeFileSync('scripts/content-import/data-legal.json', JSON.stringify({ legalPages, cancellation, profile }, null, 2) + '\n')
console.log('data-legal.json :', Object.keys(legalPages).length, 'pages juridiques,', Object.keys(cancellation).length, 'langues annulation,', Object.keys(profile).length, 'langues profil')
