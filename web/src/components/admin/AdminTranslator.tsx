'use client'

import { useEffect } from 'react'

/**
 * Admin en anglais : traduit l'affichage (textes, title, placeholder, aria-label, alt, boutons) d'après le
 * dictionnaire français → anglais src/lib/admin-i18n-en.json. Les données ne changent pas : seul l'écran est traduit.
 * Jamais traduits : champs de saisie, zones [translate="no"] (textes des clients, devis), scripts, styles, cadres.
 * Premier passage après l'hydratation (la page reste masquée jusque-là, 3 s au plus), puis à chaque mise à jour.
 */
type Dict = Record<string, string>
type Pattern = { re: RegExp; keys: string[]; en: string; weight: number }

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE', 'PRE', 'IFRAME', 'NOSCRIPT', 'SVG'])
const ATTRS = ['title', 'placeholder', 'aria-label', 'alt'] as const
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const norm = (s: string) => s.replace(/\s+/g, ' ').trim()

// Dates écrites en français (« 3 janvier 2027 », « lun. 3 janv. », « déc. ») → anglais
const MONTHS: Record<string, string> = { janvier: 'January', février: 'February', mars: 'March', avril: 'April', mai: 'May', juin: 'June', juillet: 'July', août: 'August', septembre: 'September', octobre: 'October', novembre: 'November', décembre: 'December', 'janv.': 'Jan', 'févr.': 'Feb', 'avr.': 'Apr', 'juil.': 'Jul', 'sept.': 'Sep', 'oct.': 'Oct', 'nov.': 'Nov', 'déc.': 'Dec' }
const DAYS: Record<string, string> = { lundi: 'Monday', mardi: 'Tuesday', mercredi: 'Wednesday', jeudi: 'Thursday', vendredi: 'Friday', samedi: 'Saturday', dimanche: 'Sunday', 'lun.': 'Mon', 'mar.': 'Tue', 'mer.': 'Wed', 'jeu.': 'Thu', 'ven.': 'Fri', 'sam.': 'Sat', 'dim.': 'Sun' }
const DATE_RE = new RegExp(`(^|[\\s(])(?:(${Object.keys(DAYS).map(escapeRe).join('|')}) )?(1er|\\d{1,2}) (${Object.keys(MONTHS).map(escapeRe).join('|')})(?= |$|,|\\)|\\.)`, 'g')
const translateDates = (text: string) => text.replace(DATE_RE, (_m, pre: string, day: string | undefined, num: string, month: string) => `${pre}${day ? `${DAYS[day]} ` : ''}${num === '1er' ? '1' : num} ${MONTHS[month]}`).replace(/ à (\d{1,2}) h (\d{2})/g, ' at $1:$2').replace(/ à (\d{1,2}:\d{2})/g, ' at $1')

export function buildTranslator(dict: Dict) {
  const exact = new Map<string, string>()
  const patterns: Pattern[] = []
  for (const [fr, en] of Object.entries(dict)) {
    const key = norm(fr)
    if (!/\{\w+\}/.test(key)) { exact.set(key, en); continue }
    const keys: string[] = []
    const parts = key.split(/(\{\w+\})/)
    const re = parts.map((p) => { const m = p.match(/^\{(\w+)\}$/); if (m) { keys.push(m[1]); return '(.+?)' } return escapeRe(p) }).join('')
    patterns.push({ re: new RegExp(`^${re}$`, 's'), keys, en, weight: key.replace(/\{\w+\}/g, '').length })
  }
  patterns.sort((a, b) => b.weight - a.weight)
  const enValues = new Set(Object.values(dict).map(norm))

  const translate = (raw: string, depth = 0): string | null => {
    const text = norm(raw)
    if (!text || !/[A-Za-zÀ-ÿ]/.test(text) || enValues.has(text)) return null
    const hit = exact.get(text)
    if (hit !== undefined) return hit
    const dated = translateDates(text)
    if (dated !== text) return translate(dated, depth + 1) ?? dated
    if (depth > 2) return null
    for (const p of patterns) {
      if (p.weight < 2) continue
      const m = text.match(p.re)
      if (!m) continue
      let out = p.en
      p.keys.forEach((k, i) => { const v = m[i + 1]; out = out.split(`{${k}}`).join(translate(v, depth + 1) ?? v) })
      return out
    }
    // Textes assemblés : « A · B », « A — B », « A : B »
    for (const sep of [' · ', ' — ', ' : ']) {
      if (!text.includes(sep)) continue
      const pieces = text.split(sep)
      const done = pieces.map((p) => translate(p, depth + 1))
      if (done.some((d) => d !== null)) return pieces.map((p, i) => done[i] ?? p).join(sep === ' : ' ? ': ' : sep)
    }
    return null
  }
  return translate
}

/** Garde les espaces de début et de fin du texte d'origine. */
const keepSpaces = (original: string, translated: string) => {
  const lead = original.match(/^\s*/)?.[0] ?? ''
  const trail = original.match(/\s*$/)?.[0] ?? ''
  return lead + translated + trail
}

function skipped(el: Element | null): boolean {
  for (let e = el; e; e = e.parentElement) {
    if (SKIP_TAGS.has(e.tagName.toUpperCase())) return true
    if (e.getAttribute('translate') === 'no' || e.hasAttribute('data-no-translate') || (e as HTMLElement).isContentEditable) return true
  }
  return false
}

export function AdminTranslator({ lang }: { lang: 'fr' | 'en' }) {
  useEffect(() => {
    if (lang !== 'en') return
    let observer: MutationObserver | null = null
    let cancelled = false
    const written = new WeakMap<Node, string>()
    const nativeConfirm = window.confirm
    const nativeAlert = window.alert

    import('@/lib/admin-i18n-en.json').then((mod) => {
      if (cancelled) return
      const translate = buildTranslator((mod.default ?? mod) as Dict)

      const doText = (node: Text) => {
        const value = node.nodeValue || ''
        if (written.get(node) === value || skipped(node.parentElement)) return
        const t = translate(value)
        if (t !== null) { const next = keepSpaces(value, t); node.nodeValue = next; written.set(node, next) }
        else written.set(node, value)
      }
      const doAttrs = (el: Element) => {
        if (skipped(el.parentElement)) return
        for (const a of ATTRS) {
          const v = el.getAttribute(a)
          if (!v) continue
          const t = translate(v)
          if (t !== null) el.setAttribute(a, t)
        }
        if (el instanceof HTMLInputElement && (el.type === 'submit' || el.type === 'button') && el.value) {
          const t = translate(el.value)
          if (t !== null) el.value = t
        }
      }
      const walk = (root: Node) => {
        if (root.nodeType === Node.TEXT_NODE) return doText(root as Text)
        if (root.nodeType !== Node.ELEMENT_NODE) return
        const el = root as Element
        doAttrs(el)
        if (SKIP_TAGS.has(el.tagName.toUpperCase())) return
        const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
        for (let n = tw.nextNode(); n; n = tw.nextNode()) {
          if (n.nodeType === Node.TEXT_NODE) doText(n as Text)
          else doAttrs(n as Element)
        }
      }

      window.confirm = (msg?: string) => nativeConfirm.call(window, msg ? translate(msg) ?? msg : msg)
      window.alert = (msg?: unknown) => nativeAlert.call(window, typeof msg === 'string' ? translate(msg) ?? msg : msg)

      const start = () => {
        if (cancelled) return
        walk(document.body)
        const t = translate(document.title)
        if (t) document.title = t
        document.documentElement.classList.add('admin-i18n-ready')
        observer = new MutationObserver((mutations) => {
          for (const m of mutations) {
            if (m.type === 'characterData') doText(m.target as Text)
            else if (m.type === 'attributes') doAttrs(m.target as Element)
            else m.addedNodes.forEach(walk)
          }
        })
        observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS, 'value'] })
      }
      // Après l'hydratation de la page (sinon React recréerait les textes d'origine)
      const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
      if (document.readyState === 'complete') { if (idle) idle(start, { timeout: 400 }); else setTimeout(start, 150) }
      else window.addEventListener('load', () => (idle ? idle(start, { timeout: 400 }) : setTimeout(start, 150)), { once: true })
    }).catch(() => document.documentElement.classList.add('admin-i18n-ready'))

    return () => {
      cancelled = true
      observer?.disconnect()
      window.confirm = nativeConfirm
      window.alert = nativeAlert
    }
  }, [lang])
  return null
}
