/**
 * Textes d'un composant lus dans les traductions (modifiables dans Sanity > Textes du site, 21/12/2026).
 * fill('Bonjour {name}', { name: 'Vonjy' }) remplace les repères {…}.
 */
export type Copy = Record<string, string>

export function fill(template: string, values: Record<string, string | number>) {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match))
}

/**
 * Textes avec repères utilisés comme des fonctions : copyFns(copy, { fromNote: ['d'] }) donne copy.fromNote(5)
 * à partir du modèle « … pour {d} jours … ». Les autres clés restent des textes.
 */
export function copyFns<K extends string, E extends object = Record<never, never>>(copy: Copy, fns: Record<K, readonly string[]>, extras?: E) {
  const out: Record<string, unknown> = { ...copy }
  for (const [key, names] of Object.entries(fns) as [K, readonly string[]][]) {
    const template = copy[key] || ''
    out[key] = (...args: (string | number)[]) => fill(template, Object.fromEntries(names.map((n, i) => [n, args[i] ?? ''])))
  }
  Object.assign(out, extras)
  return out as Copy & Record<K, (...args: (string | number)[]) => string> & E
}

/** Sous-liste de textes rangée sous « prefix_clé » : copyGroup(copy, 'kinds').special lit copy.kinds_special. */
export function copyGroup(copy: Copy, prefix: string): Copy {
  return Object.fromEntries(Object.entries(copy).filter(([k]) => k.startsWith(`${prefix}_`)).map(([k, v]) => [k.slice(prefix.length + 1), v]))
}

/** Liste de textes (ex. éléments inclus) : copyList(copy, 'includedItems'). */
export function copyList(copy: Copy, key: string): string[] {
  const value = (copy as Record<string, unknown>)[key]
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []
}
