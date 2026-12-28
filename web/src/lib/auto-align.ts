import { randomUUID } from 'node:crypto'
import { sanityConfig } from '@/lib/sanity'
import { sanityTranslationClient, studioEditUrl } from '@/lib/translation-status'

/**
 * Alignement automatique (28/12/2026). Seule référence : la dernière modification de la version modifiée.
 * Pour chaque langue en retard, on lit dans l'historique Sanity la version modifiée telle qu'elle était quand
 * cette langue a été publiée pour la dernière fois (« base »), on la compare à la version actuelle, et on reporte
 * cette différence, et elle seule, dans un BROUILLON de l'autre langue (jamais publié automatiquement).
 *
 * Règle de report d'une valeur modifiée :
 *  - elle était identique dans les deux langues (photo, masquage, réglage, lien, chiffre…) : copiée telle quelle ;
 *  - elle était différente (un texte traduit) : laissée telle quelle et signalée « à traduire » (pas de traduction auto).
 * Les blocs se correspondent d'une langue à l'autre grâce au document `blockLinks.<groupe>` (jamais affiché sur le
 * site) ; un bloc sans équivalent est signalé « à faire à la main ».
 */

export const BLOCK_LINKS_TYPE = 'blockLinks'
export { documentAt }
type J = any // eslint-disable-line @typescript-eslint/no-explicit-any

export type AlignReport = {
  language: string
  draftId: string | null
  studioUrl: string | null
  applied: string[]
  translate: string[]
  manual: string[]
}
export type AlignRun = { _key?: string; at: string; source: string; sourceRev: string; results: AlignReport[] }
type Link = { _key: string; fr?: string; en?: string; it?: string }

const BLOCK_NAMES: Record<string, string> = {
  heroBlock: 'Bannière (Hero)', circuitOfYearBlock: 'Circuit de l’année', vonjyIntroBlock: 'Présentation de Vonjy', headingBlock: 'Titre et sous-titre',
  textMediaBlock: 'Texte + photo', alternatingBlock: 'Texte + photos (alterné)', imageBlock: 'Image seule', cardsBlock: 'Cartes image + texte',
  featuresBlock: 'Points forts', commitmentsBlock: 'Engagements', galleryBlock: 'Galerie photos', puzzleGalleryBlock: 'Galerie en collage',
  imageMarqueeBlock: 'Bandeau de photos', slider3dBlock: 'Carrousel 3D', videoBlock: 'Vidéo', testimonialBlock: 'Avis clients',
  tripadvisorBlock: 'Avis Tripadvisor', homeFaqBlock: 'Mini-FAQ', faqBlock: 'FAQ', ctaBlock: 'Appel à l’action', contactFormBlock: 'Formulaire de contact',
  customQuoteBlock: 'Formulaire de devis', promotionsBlock: 'Offres du moment',
}
const FIELD_NAMES: Record<string, string> = {
  title: 'titre', subtitle: 'sous-titre', eyebrow: 'surtitre', content: 'texte', text: 'texte', description: 'description', alt: 'texte alternatif',
  caption: 'légende', label: 'libellé', excerpt: 'extrait', cardTagline: 'accroche de la carte', cardSummary: 'résumé de la carte', seo: 'SEO',
  metaTitle: 'titre SEO', metaDescription: 'description SEO', question: 'question', answer: 'réponse', items: 'éléments', cards: 'cartes',
  ctaPrimary: 'bouton principal', ctaSecondary: 'bouton secondaire', body: 'texte', heading: 'titre', featuredImage: 'image principale', routeStops: 'étapes',
}
/** Jamais copiés : identité de la version, langue, adresse. */
const TOP_EXCLUDED = new Set(['_id', '_rev', '_createdAt', '_updatedAt', '_system', '_type', 'language', 'translationGroup', 'slug', 'key'])

const isObj = (v: J) => v !== null && typeof v === 'object' && !Array.isArray(v)
const stable = (v: J): string => (Array.isArray(v) ? `[${v.map(stable).join(',')}]` : isObj(v) ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stable(v[k])}`).join(',')}}` : JSON.stringify(v ?? null))
const same = (a: J, b: J) => stable(a) === stable(b)
/** Vide, faux, liste vide : équivalents (un réglage non coché vaut un réglage absent). */
const isRef = (v: J): boolean => isObj(v) && typeof v._ref === 'string'
const isEmpty = (v: J): boolean =>
  v === undefined || v === null || v === false || v === '' || (Array.isArray(v) && v.length === 0) || (isObj(v) && !isRef(v) && Object.keys(v).filter((k) => !k.startsWith('_')).every((k) => isEmpty(v[k])))
const sameOrEmpty = (a: J, b: J) => same(a, b) || (isEmpty(a) && isEmpty(b))
const clone = <T,>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)))
const isPortableText = (v: J) => Array.isArray(v) && v.some((x) => isObj(x) && x._type === 'block')
const fieldName = (k: string) => FIELD_NAMES[k] || k
const hasText = (v: J): boolean => (typeof v === 'string' ? /[A-Za-zÀ-ÿ]{2,}/.test(v) && !/^(https?:|\/|#|mailto:|tel:)/.test(v) : Array.isArray(v) ? v.some(hasText) : isObj(v) ? Object.entries(v).some(([k, x]) => !k.startsWith('_') && k !== 'asset' && hasText(x)) : false)
export const blockLabel = (b: J) => {
  const t = (b?.title || b?.heading || b?.subtitle || b?.image?.alt || '').toString().replace(/\s+/g, ' ').trim()
  return `${BLOCK_NAMES[b?._type] || b?._type}${t ? ` « ${t.slice(0, 60)} »` : ''}`
}

export type Notes = { applied: string[]; translate: string[]; manual: string[] }

/** Reporte la différence base → cur sur target (valeurs de l'autre langue). */
function applyDiff(base: J, cur: J, target: J, where: string, notes: Notes): J {
  if (sameOrEmpty(base, cur)) return target
  // Déjà reporté (alignement préparé une deuxième fois)
  if (sameOrEmpty(target, cur)) return target
  if (sameOrEmpty(target, base)) {
    notes.applied.push(where)
    return clone(cur)
  }
  // Photo ou lien vers un document propre à cette langue : on ne le remplace pas
  if (isRef(cur) || isRef(base) || isRef(target)) {
    notes.manual.push(`${where.replace(/ › asset$/, '')} : photo (ou lien) propre à cette langue, à changer à la main si besoin`)
    return target
  }
  if (isObj(cur) && (isObj(target) || target === undefined) && (isObj(base) || base === undefined)) {
    base = base || {}
    target = target || {}
    const out: J = { ...target }
    for (const k of new Set([...Object.keys(base), ...Object.keys(cur)])) {
      if (k === '_key' || k === '_type') continue
      const v = applyDiff(base[k], cur[k], target[k], `${where} › ${fieldName(k)}`, notes)
      if (v === undefined) delete out[k]
      else out[k] = v
    }
    return out
  }
  if (Array.isArray(base) && Array.isArray(cur) && Array.isArray(target) && !isPortableText(cur) && cur.every(isObj)) {
    const keys = (a: J[]) => a.map((x) => x._key ?? '').join('|')
    if (keys(base) === keys(cur) && base.length === target.length) {
      return target.map((t: J, i: number) => applyDiff(base[i], cur[i], t, `${where} › n° ${i + 1}`, notes))
    }
    notes.manual.push(`${where} : éléments ajoutés, retirés ou déplacés`)
    return target
  }
  if (typeof cur === 'string' || isPortableText(cur) || isPortableText(base) || (Array.isArray(cur) && cur.every((x) => typeof x === 'string'))) {
    notes.translate.push(where)
    return target
  }
  if (hasText(cur) || hasText(base)) notes.translate.push(where)
  else notes.manual.push(`${where} : valeur différente dans cette langue`)
  return target
}

// Correspondance des blocs par leurs photos (n'importe quelle position), puis par type dans l'ordre
const assets = (o: J): string[] => {
  const out: string[] = []
  const walk = (v: J) => {
    if (!v || typeof v !== 'object') return
    if (Array.isArray(v)) return v.forEach(walk)
    if (v.asset?._ref) out.push(v.asset._ref)
    for (const k of Object.keys(v)) if (k !== 'asset') walk(v[k])
  }
  walk(o)
  return out
}
export function matchBlocks(a: J[], b: J[], orderFallback = true): Map<number, number> {
  const pairs = new Map<number, number>()
  const usedB = new Set<number>()
  const cand: [number, number, number][] = []
  a.forEach((x, i) => {
    const ax = new Set(assets(x))
    if (!ax.size) return
    b.forEach((y, j) => {
      if (x._type !== y._type) return
      const k = assets(y).filter((r) => ax.has(r)).length
      if (k) cand.push([k, i, j])
    })
  })
  cand.sort((p, q) => q[0] - p[0] || Math.abs(p[1] - p[2]) - Math.abs(q[1] - q[2]))
  for (const [, i, j] of cand) if (!pairs.has(i) && !usedB.has(j)) { pairs.set(i, j); usedB.add(j) }
  if (!orderFallback) return pairs
  const anchors: number[][] = [[-1, -1], ...[...pairs.entries()].sort((p, q) => p[0] - q[0]), [a.length, b.length]]
  for (let t = 0; t + 1 < anchors.length; t++) {
    const [ia, ja] = anchors[t]
    const [ib, jb] = anchors[t + 1]
    if (jb <= ja) continue
    let j = ja + 1
    for (let i = ia + 1; i < ib; i++) {
      if (pairs.has(i)) continue
      for (let jj = j; jj < jb; jj++) if (!usedB.has(jj) && b[jj]._type === a[i]._type) { pairs.set(i, jj); usedB.add(jj); j = jj + 1; break }
    }
  }
  return pairs
}

/** Report de la différence des blocs (modules), avec la table de correspondance (modifiée sur place). */
function alignModules(B: J[], C: J[], T: J[], src: string, tgt: string, links: Link[], notes: Notes): J[] {
  const tKeys = new Set(T.map((b) => b._key))
  const linkOf = (sk: string) => links.find((l) => (l as J)[src] === sk)
  const map = new Map<string, string>()
  for (const b of B) { const l = linkOf(b._key); const tk = l && (l as J)[tgt]; if (tk && tKeys.has(tk)) map.set(b._key, tk) }
  // Blocs de la base pas encore reliés : correspondance par photos / type parmi les blocs libres de l'autre langue
  // (un bloc déjà relié, même retiré depuis, n'est jamais relié une seconde fois)
  const freeB = B.filter((b) => !map.has(b._key) && !(linkOf(b._key) as J)?.[tgt])
  const linkedT = new Set([...map.values(), ...links.map((l) => (l as J)[tgt]).filter(Boolean)])
  const freeT = T.filter((b) => !linkedT.has(b._key))
  // Même suite de blocs dans les deux langues : correspondance par position ; sinon seulement par photo commune
  const sameShape = B.length === T.length && B.every((x, i) => x._type === T[i]._type)
  if (freeB.length && freeT.length) {
    const pairs = sameShape
      ? new Map(freeB.map((x, i) => [i, freeT.indexOf(T[B.indexOf(x)])] as [number, number]).filter(([, j]) => j >= 0))
      : matchBlocks(freeB, freeT, false)
    if (!sameShape) {
      // Type présent une seule fois dans chaque langue (ex. la bannière) : même bloc
      const count = (list: J[], t: string) => list.filter((x) => x._type === t).length
      const usedJ = new Set(pairs.values())
      freeB.forEach((x, i) => {
        if (pairs.has(i) || count(B, x._type) !== 1 || count(T, x._type) !== 1) return
        const j = freeT.findIndex((y) => y._type === x._type)
        if (j >= 0 && !usedJ.has(j)) { pairs.set(i, j); usedJ.add(j) }
      })
    }
    for (const [i, j] of pairs) {
      const sk = freeB[i]._key, tk = freeT[j]._key
      map.set(sk, tk)
      const l = linkOf(sk) || links.find((x) => (x as J)[tgt] === tk)
      if (l) { (l as J)[src] = sk; (l as J)[tgt] = tk } else links.push({ _key: randomUUID().slice(0, 12), [src]: sk, [tgt]: tk } as Link)
    }
  }
  const bKeys = new Set(B.map((b) => b._key))
  const cKeys = new Set(C.map((b) => b._key))
  let out = [...T]
  // Retirés
  for (const b of B.filter((x) => !cKeys.has(x._key))) {
    const tk = map.get(b._key)
    if (tk) { notes.applied.push(`${blockLabel(out.find((x) => x._key === tk))} : bloc retiré (comme ${blockLabel(b)})`); out = out.filter((x) => x._key !== tk) }
    else if ((linkOf(b._key) as J)?.[tgt]) continue // déjà retiré
    else notes.manual.push(`${blockLabel(b)} : retiré, mais sans équivalent dans cette langue`)
  }
  // Modifiés
  for (const c of C.filter((x) => bKeys.has(x._key))) {
    const b = B.find((x) => x._key === c._key)
    if (same(b, c)) continue
    const tk = map.get(c._key)
    const t = tk && out.find((x) => x._key === tk)
    if (!t) { notes.manual.push(`${blockLabel(c)} : modifié, mais sans équivalent dans cette langue`); continue }
    const nb = applyDiff(b, c, t, blockLabel(t), notes)
    out = out.map((x) => (x._key === tk ? { ...nb, _key: tk, _type: t._type } : x))
  }
  // Ajoutés (copiés, texte de la langue modifiée à traduire)
  const added = C.filter((x) => !bKeys.has(x._key))
  for (const c of added) {
    const already = (linkOf(c._key) as J)?.[tgt]
    if (already && out.some((x) => x._key === already)) { map.set(c._key, already); continue } // déjà ajouté
    const nk = randomUUID().replace(/-/g, '').slice(0, 12)
    map.set(c._key, nk)
    const l = linkOf(c._key)
    if (l) (l as J)[tgt] = nk
    else links.push({ _key: randomUUID().slice(0, 12), [src]: c._key, [tgt]: nk } as Link)
    // Placé après l'équivalent du bloc qui le précède dans la langue modifiée
    const idx = C.indexOf(c)
    let pos = 0
    for (let i = idx - 1; i >= 0; i--) {
      const prev = map.get(C[i]._key)
      const p = prev ? out.findIndex((x) => x._key === prev) : -1
      if (p >= 0) { pos = p + 1; break }
    }
    out.splice(pos, 0, { ...clone(c), _key: nk })
    notes.applied.push(`${blockLabel(c)} : bloc ajouté`)
    if (hasText(c)) notes.translate.push(`${blockLabel(c)} : bloc ajouté, texte encore dans la langue d’origine`)
  }
  // Ordre : seuls les blocs réellement déplacés dans la langue modifiée bougent (hors plus longue suite inchangée),
  // replacés juste après l'équivalent de leur nouveau voisin du dessus. L'ordre propre à cette langue est gardé.
  const commonB = B.map((x) => x._key).filter((k) => cKeys.has(k))
  const commonC = C.map((x) => x._key).filter((k) => bKeys.has(k))
  const kept = lcs(commonB, commonC)
  const moved = commonC.filter((k) => !kept.has(k))
  const movedLabels = new Set<string>()
  // Répété jusqu'à stabilité (un bloc replacé peut changer la place d'un autre) : même résultat à chaque préparation
  for (let round = 0; round < 6; round++) {
  const start = out.map((x) => x._key).join()
  for (const sk of moved) {
    const tk = map.get(sk)
    const block = tk && out.find((x) => x._key === tk)
    if (!block) continue
    const rest = out.filter((x) => x._key !== tk)
    const idx = C.findIndex((x) => x._key === sk)
    let pos = 0
    for (let i = idx - 1; i >= 0; i--) {
      const prev = map.get(C[i]._key)
      const p = prev ? rest.findIndex((x) => x._key === prev) : -1
      if (p >= 0) { pos = p + 1; break }
    }
    const before = out.map((x) => x._key).join()
    rest.splice(pos, 0, block)
    out = rest
    if (out.map((x) => x._key).join() !== before) movedLabels.add(`${blockLabel(block)} : déplacé`)
  }
  if (out.map((x) => x._key).join() === start) break
  }
  notes.applied.push(...movedLabels)
  return out
}

/** Calcul pur : la version `target` (autre langue) avec la différence base → source reportée. `links` et `notes` sont complétés. */
export function alignDocument(base: J, source: J, target: J, links: Link[], notes: Notes): J {
  const next: J = { ...target }
  for (const k of new Set([...Object.keys(base), ...Object.keys(source)])) {
    if (TOP_EXCLUDED.has(k) || k === 'modules') continue
    const v = applyDiff(base[k], source[k], target[k], fieldName(k), notes)
    if (v === undefined) delete next[k]
    else next[k] = v
  }
  if (Array.isArray(source.modules) || Array.isArray(base.modules)) {
    next.modules = alignModules(base.modules || [], source.modules || [], target.modules || [], source.language, target.language, links, notes)
  }
  return next
}

/** Plus longue suite commune (clés restées dans le même ordre). */
function lcs(a: string[], b: string[]): Set<string> {
  const D = Array.from({ length: a.length + 1 }, () => Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) D[i][j] = a[i] === b[j] ? D[i + 1][j + 1] + 1 : Math.max(D[i + 1][j], D[i][j + 1])
  const out = new Set<string>()
  let i = 0, j = 0
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { out.add(a[i]); i++; j++ } else if (D[i + 1][j] >= D[i][j + 1]) i++; else j++ }
  return out
}

async function documentAt(id: string, time: string): Promise<J | null> {
  const url = `https://${sanityConfig.projectId}.api.sanity.io/v2021-06-07/data/history/${sanityConfig.dataset}/documents/${encodeURIComponent(id)}?time=${encodeURIComponent(time)}`
  const res = await fetch(url, { headers: { Authorization: `Bearer ${process.env.SANITY_API_WRITE_TOKEN}` }, cache: 'no-store' })
  if (!res.ok) return null
  const json = (await res.json()) as { documents?: J[] }
  return json.documents?.[0] || null
}

export const blockLinksId = (group: string) => `blockLinks.${group.replace(/[^a-zA-Z0-9_-]/g, '_')}`

/**
 * Prépare l'alignement d'une page : un brouillon par langue en retard. `dryRun` : calcule sans rien écrire.
 * `group` : « page:<groupe> » ou « legal:<page> » (même identifiant que la page « Pages à aligner »).
 */
export async function prepareAlignment(group: string, { dryRun = false } = {}): Promise<AlignRun> {
  const client = sanityTranslationClient(true)
  const [kind, value] = [group.split(':')[0], group.slice(group.indexOf(':') + 1)]
  const filter = kind === 'page' ? '_type == "page" && coalesce(translationGroup, slug.current) == $v' : '_type == "legalPage" && key == $v'
  const all = await client.fetch<J[]>(`*[${filter}]`, { v: value })
  const published = all.filter((d) => !d._id.startsWith('drafts.') && d.language)
  if (published.length < 2) throw new Error('Une seule langue pour cette page.')
  const source = published.reduce((a, b) => (Date.parse(a._updatedAt) >= Date.parse(b._updatedAt) ? a : b))
  const linksId = blockLinksId(group)
  const stored = await client.getDocument<{ links?: Link[] }>(linksId)
  const links: Link[] = clone(stored?.links || [])
  const results: AlignReport[] = []
  const tx = client.transaction()
  for (const pub of published) {
    if (pub._id === source._id) continue
    // Langue publiée avec (ou après) la version modifiée : rien à reporter
    if (Date.parse(source._updatedAt) - Date.parse(pub._updatedAt) <= 60 * 60 * 1000) continue
    const notes: Notes = { applied: [], translate: [], manual: [] }
    const base = await documentAt(source._id, pub._updatedAt)
    if (!base) { results.push({ language: pub.language, draftId: null, studioUrl: null, applied: [], translate: [], manual: ['Historique de la version modifiée introuvable : à faire à la main.'] }); continue }
    const draft = all.find((d) => d._id === `drafts.${pub._id}`)
    const target: J = clone(draft || pub)
    const next = alignDocument(base, source, target, links, notes)
    const changed = !same({ ...next, _rev: 0, _updatedAt: 0 }, { ...target, _rev: 0, _updatedAt: 0 })
    const draftId = `drafts.${pub._id}`
    if (changed && !dryRun) {
      const doc = { ...next, _id: draftId }
      delete doc._rev; delete doc._updatedAt; delete doc._createdAt; delete doc._system
      tx.createOrReplace(doc)
    }
    results.push({ language: pub.language, draftId: changed ? draftId : null, studioUrl: changed ? studioEditUrl(pub._id, pub._type) : null, ...notes })
  }
  const run: AlignRun = { _key: randomUUID().slice(0, 12), at: new Date().toISOString(), source: source.language, sourceRev: source._rev, results }
  if (!dryRun) {
    tx.createIfNotExists({ _id: linksId, _type: BLOCK_LINKS_TYPE, group, links: [] })
    tx.patch(linksId, (p) => p.set({ group, links, lastRun: run }))
    await tx.commit()
  }
  return run
}

/** Derniers alignements préparés, par groupe (pour l'affichage). */
export async function getLastRuns(groups: string[]): Promise<Record<string, AlignRun>> {
  if (!groups.length) return {}
  try {
    const docs = await sanityTranslationClient(true).fetch<{ group: string; lastRun?: AlignRun }[]>(`*[_id in $ids]{group, lastRun}`, { ids: groups.map(blockLinksId) })
    return Object.fromEntries(docs.filter((d) => d.lastRun).map((d) => [d.group, d.lastRun as AlignRun]))
  } catch {
    return {}
  }
}
