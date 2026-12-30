/**
 * Différences entre un brouillon et sa version en ligne, dites avec les titres des champs de Studio
 * (vue « Modifications non publiées », 30/12/2026). Lecture seule, sans dépendance : testable seul.
 */
export type SchemaNode = {
  name?: string
  title?: string
  fields?: { name: string; type: SchemaNode }[]
  of?: SchemaNode[]
  preview?: { select?: Record<string, string> }
}
type Obj = Record<string, unknown>

const MAX_TEXT = 70
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v)
const isKeyed = (v: unknown): v is Obj[] => Array.isArray(v) && v.length > 0 && v.every((x) => isObj(x) && typeof x._key === 'string')
const isRichText = (v: unknown) => Array.isArray(v) && v.some((x) => isObj(x) && x._type === 'block')
/** Vide pour Vonjy : champ absent, texte vide, liste vide. */
const isEmpty = (v: unknown): boolean => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0) || (isObj(v) && Object.keys(v).every((k) => k === '_type' || k === '_key'))

/** Même contenu, quel que soit l'ordre des champs. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b || (isEmpty(a) && isEmpty(b))) return true
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]))
  if (isObj(a) && isObj(b)) return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => same(a[k], b[k]))
  return false
}

const cut = (s: string) => {
  const t = s.replace(/\s+/g, ' ').trim()
  return t.length > MAX_TEXT ? `${t.slice(0, MAX_TEXT - 1).trimEnd()}…` : t
}
const nameOf = (type: SchemaNode | undefined, fallback: string) => type?.title || fallback
const fieldType = (type: SchemaNode | undefined, key: string) => type?.fields?.find((f) => f.name === key)?.type
const read = (o: unknown, path: string): unknown => path.split('.').reduce<unknown>((v, k) => (isObj(v) ? v[k] : undefined), o)

/** Titre d'un contenu ou d'un bloc : celui de l'aperçu Studio, sinon un champ habituel. */
export function titleOf(doc: Obj | undefined, type: SchemaNode | undefined): string {
  for (const path of [type?.preview?.select?.title, 'title', 'name', 'label', 'question', 'heading', 'place', 'title.fr', 'name.fr', 'alt']) {
    const v = path ? read(doc, path) : undefined
    if (typeof v === 'string' && v.trim()) return cut(v)
  }
  return ''
}

const keysOf = (a: Obj, b: Obj, type?: SchemaNode) => {
  const all = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => !k.startsWith('_') && !same(a[k], b[k]))
  const order = (type?.fields || []).map((f) => f.name)
  const rank = (k: string) => (order.includes(k) ? order.indexOf(k) : order.length)
  return all.sort((x, y) => rank(x) - rank(y))
}

function describeList(label: string, type: SchemaNode | undefined, before: Obj[], after: Obj[]): string[] {
  const typeOf = (item: Obj) => type?.of?.find((t) => t.name === item._type) || (type?.of?.length === 1 ? type.of[0] : undefined)
  const itemName = (item: Obj) => {
    const t = typeOf(item)
    const title = titleOf(item, t)
    return [nameOf(t, 'élément'), title && `« ${title} »`].filter(Boolean).join(' ')
  }
  const old = new Map(before.map((x) => [x._key as string, x]))
  const now = new Set(after.map((x) => x._key as string))
  const lines: string[] = []
  for (const item of after) {
    const prev = old.get(item._key as string)
    if (!prev) lines.push(`${label} : ajouté, ${itemName(item)}`)
    else if (!same(prev, item)) {
      const t = typeOf(item)
      const fields = keysOf(prev, item, t).map((k) => nameOf(fieldType(t, k), k))
      lines.push(`${label} : modifié, ${itemName(item)}${fields.length ? ` (${fields.join(', ')})` : ''}`)
    }
  }
  for (const item of before) if (!now.has(item._key as string)) lines.push(`${label} : supprimé, ${itemName(item)}`)
  const order = (list: Obj[], keep: (k: string) => boolean) => list.map((x) => x._key as string).filter(keep).join()
  if (order(before, (k) => now.has(k)) !== order(after, (k) => old.has(k))) lines.push(`${label} : ordre changé`)
  return lines
}

/** Une phrase par modification. Liste vide : le brouillon est identique à la version en ligne. */
export function describeChanges(published: Obj, draft: Obj, type?: SchemaNode): string[] {
  return keysOf(published, draft, type).flatMap((key) => {
    const a = published[key]
    const b = draft[key]
    const t = fieldType(type, key)
    const label = nameOf(t, key)
    if (!isRichText(a) && !isRichText(b) && (isKeyed(a) || isKeyed(b)) && (isEmpty(a) || isKeyed(a)) && (isEmpty(b) || isKeyed(b)))
      return describeList(label, t, (a as Obj[]) || [], (b as Obj[]) || [])
    if (isEmpty(b)) return [`${label} : vidé`]
    if (typeof b === 'boolean') return [`${label} : ${b ? 'coché' : 'décoché'}`]
    if (typeof b === 'string' || typeof b === 'number') return [isEmpty(a) ? `${label} : « ${cut(String(b))} » (vide avant)` : `${label} : « ${cut(String(a))} » → « ${cut(String(b))} »`]
    if (isObj(b) && !b.asset && !b._ref) {
      const fields = keysOf(isObj(a) ? a : {}, b, t).map((k) => nameOf(fieldType(t, k), k))
      if (fields.length) return [`${label} : ${fields.join(', ')}`]
    }
    return [isEmpty(a) ? `${label} : ajouté` : `${label} : modifié`]
  })
}
