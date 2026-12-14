'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Search, X } from 'lucide-react'
import { ClientAvatar } from './ClientAvatar'

type Result = { id: string; reference: string; name: string; contact: string; status: string; startDate: string | null; archived: boolean; test: boolean }

const STATUS_LABEL: Record<string, string> = { NOUVEAU: 'Nouveau', CONTACTE: 'Contacté', DEVIS_ENVOYE: 'Devis envoyé', CONFIRME: 'Confirmé', PERDU: 'Perdu' }
export const ADMIN_SEARCH_EVENT = 'admin-search-open'

/** Bouton qui ouvre la recherche rapide (barre du haut, menu du téléphone). */
export function AdminSearchButton({ variant = 'bar' }: { variant?: 'bar' | 'icon' }) {
  const open = () => window.dispatchEvent(new Event(ADMIN_SEARCH_EVENT))
  if (variant === 'icon')
    return (
      <button type="button" onClick={open} aria-label="Rechercher une demande" className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/10">
        <Search className="h-5 w-5" aria-hidden="true" />
      </button>
    )
  return (
    <button
      type="button"
      onClick={open}
      className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs text-white/70 transition hover:bg-white/15 hover:text-white"
    >
      <Search className="h-3.5 w-3.5" aria-hidden="true" />
      Rechercher
      <kbd className="rounded border border-white/20 px-1 font-sans text-[10px] text-white/60">Ctrl K</kbd>
    </button>
  )
}

/**
 * Recherche rapide (Ctrl+K ou ⌘K, ou bouton) : référence, nom, e-mail ou téléphone.
 * Flèches pour choisir, Entrée pour ouvrir la fiche, Échap pour fermer.
 */
export function AdminSearch() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Result[]>([])
  const [loading, setLoading] = useState(false)
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(true)
      }
    }
    const onOpen = () => setOpen(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener(ADMIN_SEARCH_EVENT, onOpen)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener(ADMIN_SEARCH_EVENT, onOpen)
    }
  }, [])

  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.focus(), 20)
    else {
      setQuery('')
      setResults([])
    }
  }, [open])

  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setResults([])
      return
    }
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/admin/search?q=${encodeURIComponent(q)}`, { signal: controller.signal })
        const data = (await res.json()) as { results: Result[] }
        setResults(data.results || [])
        setActive(0)
      } catch {
        // recherche annulée ou hors ligne : on garde les résultats précédents
      } finally {
        setLoading(false)
      }
    }, 200)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  const go = (r: Result | undefined) => {
    if (!r) return
    setOpen(false)
    router.push(`/admin/demandes/${r.id}`)
  }

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/40 px-3 pt-[12vh] backdrop-blur-sm print:hidden" onMouseDown={() => setOpen(false)}>
      <div role="dialog" aria-modal="true" aria-label="Rechercher une demande" className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-gray-200 px-4">
          {loading ? <Loader2 className="h-5 w-5 animate-spin text-gray-400" aria-hidden="true" /> : <Search className="h-5 w-5 text-gray-400" aria-hidden="true" />}
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpen(false)
              else if (e.key === 'ArrowDown') {
                e.preventDefault()
                setActive((i) => Math.min(i + 1, results.length - 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActive((i) => Math.max(i - 1, 0))
              } else if (e.key === 'Enter') go(results[active])
            }}
            placeholder="Référence, nom, e-mail ou téléphone…"
            aria-label="Rechercher"
            className="h-14 flex-1 bg-transparent text-base text-gray-900 outline-none placeholder:text-gray-400"
          />
          <button type="button" onClick={() => setOpen(false)} aria-label="Fermer" className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <ul className="max-h-[60vh] overflow-y-auto py-2" role="listbox">
          {query.trim().length >= 2 && !loading && results.length === 0 && <li className="px-4 py-6 text-center text-sm text-gray-500">Aucune demande trouvée.</li>}
          {query.trim().length < 2 && <li className="px-4 py-6 text-center text-sm text-gray-400">Tapez au moins 2 caractères.</li>}
          {results.map((r, i) => (
            <li key={r.id} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => go(r)}
                className={`flex w-full items-center gap-3 px-4 py-2.5 text-left ${i === active ? 'bg-gray-100' : ''}`}
              >
                <ClientAvatar name={r.name || '?'} status={r.test ? undefined : r.status} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-gray-900">{r.name || '—'}</span>
                  <span className="block truncate text-xs text-gray-500">
                    {r.reference} · {STATUS_LABEL[r.status] || r.status}
                    {r.startDate ? ` · départ ${r.startDate.split('-').reverse().join('/')}` : ''}
                    {r.contact ? ` · ${r.contact}` : ''}
                  </span>
                </span>
                {r.test && <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-semibold text-purple-800">test</span>}
                {r.archived && <span className="rounded-full bg-gray-200 px-2 py-0.5 text-[10px] font-semibold text-gray-700">archivée</span>}
              </button>
            </li>
          ))}
        </ul>
        <p className="hidden border-t border-gray-100 px-4 py-2 text-[11px] text-gray-400 sm:block">↑ ↓ pour choisir · Entrée pour ouvrir · Échap pour fermer</p>
      </div>
    </div>
  )
}
