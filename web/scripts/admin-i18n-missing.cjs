/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Admin en anglais : liste les textes français de l'Admin absents du dictionnaire src/lib/admin-i18n-en.json.
 * Usage (depuis web/) : node scripts/admin-i18n-missing.cjs
 * Ajoutez ensuite chaque texte listé au dictionnaire, avec sa traduction (variables {0}, {1}… conservées).
 * Déjà traduits, donc ignorés : les paires écrites dans le code, tr(lang, 'Texte', 'Text') ou t('Texte', 'Text').
 */
const fs = require('fs')
const path = require('path')
const ts = require(require.resolve('typescript', { paths: [process.cwd(), path.join(process.cwd(), '..')] }))

const ROOTS = ['src/app/admin', 'src/components/admin']
const LIBS = ['admin-guides', 'payment-actions', 'trip-pricing', 'request-checklist', 'trip-modification', 'email-check', 'documents', 'quote-programme-actions', 'quote-expiry', 'quote-status', 'quote-prep-actions', 'quote-archive', 'payment-settings', 'document-actions', 'crm', 'commercial-actions', 'circuit-distance', 'accounting', 'quote-programme-shared', 'quote-amount-actions', 'follow-up-actions', 'admin-access', 'trip-status', 'trip-pricing-actions', 'quote-amount', 'quote-actions', 'flash', 'email-check-actions', 'document-kinds', 'crm-actions', 'commercial', 'capacity-alerts', 'admin-alerts', 'fleet-capacity', 'circuit-duration-actions', 'admin-header-stats', 'crm-clients', 'payments', 'season', 'quote-prep', 'quote-programme', 'cancellation', 'customer-testimonials', 'promo-pricing']
const files = []
const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.tsx?$/.test(f)) files.push(p) } }
ROOTS.forEach(walk)
LIBS.forEach((l) => { const p = `src/lib/${l}.ts`; if (fs.existsSync(p)) files.push(p) })

const looksFrench = (s) => /[àâçéèêëîïôûùüœ]/i.test(s) || /\b(le|la|les|des|du|de|et|pour|avec|une?|est|vous|au|aux|sur|sans|dans|par|ou|ce|cette|son|sa|ses|votre|vos|pas)\b/i.test(s)
const isText = (s) => s.length >= 2 && /[A-Za-zÀ-ÿ]/.test(s) && !/^[a-z0-9_.\-/:#?=&[\]]+$/.test(s) && !/\b(px|py|text|bg|rounded|flex|grid|border|font|hover|mt|mb|gap)-[\w[]/.test(s) && looksFrench(s)
const dict = JSON.parse(fs.readFileSync('src/lib/admin-i18n-en.json', 'utf8'))
const dec = (s) => s.replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&#10;/g, '\n').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const slots = (s) => s.replace(/\{\w+\}/g, '{}') // {0} dans le code = {password} dans le dictionnaire
const known = new Set(Object.keys(dict).map(slots))
const missing = new Map()
const add = (s, f) => { s = dec(s.replace(/\s+/g, ' ').trim()); if (isText(s) && !known.has(slots(s))) missing.set(s, path.relative('.', f)) }
// tr(lang, fr, en), t(fr, en), T(fr, en) : le français est suivi de son anglais
const isPaired = (n) => { const p = n.parent; if (!p || !ts.isCallExpression(p) || !/^(tr|t|T)$/.test(p.expression.getText())) return false; const next = p.arguments[p.arguments.indexOf(n) + 1]; return Boolean(next && (ts.isStringLiteral(next) || ts.isTemplateExpression(next) || ts.isNoSubstitutionTemplateLiteral(next))) }
for (const f of files) {
  const sf = ts.createSourceFile(f, fs.readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const visit = (n) => {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n) || isPaired(n)) return
    if (ts.isJsxText(n)) add(n.text, f)
    else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) { const p = n.parent; if (!(p && ts.isJsxAttribute(p) && /^(className|href|src|id|key|name|type|htmlFor|rel|target|role)$/.test(p.name.getText()))) add(n.text, f) }
    else if (ts.isTemplateExpression(n)) { let s = n.head.text; n.templateSpans.forEach((sp, i) => { s += `{${i}}${sp.literal.text}` }); add(s, f) }
    ts.forEachChild(n, visit)
  }
  visit(sf)
}
for (const [s, f] of missing) console.log(`${f}\t${s}`)
console.error(`${missing.size} texte(s) sans traduction anglaise.`)
