'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export type DossierTab = { id: string; number: string; label: string; badge?: string | number | null; tone?: 'alert' | 'ok' | null }

/**
 * Rubriques de la fiche d'une demande. Toutes les rubriques restent dans la page (formulaires conservés,
 * impression complète) ; une seule est affichée à l'écran.
 * Liens directs : #rubrique-<id> ouvre une rubrique ; une ancre existante (#paiements, #documents, #affectation…)
 * ouvre la rubrique qui la contient puis fait défiler jusqu'à elle.
 */
export function DossierTabs({ tabs, panels, initial }: { tabs: DossierTab[]; panels: Record<string, React.ReactNode>; initial: string }) {
  const [active, setActive] = useState(initial)
  const listRef = useRef<HTMLOListElement>(null)

  const openFromHash = useCallback(() => {
    const hash = decodeURIComponent(window.location.hash.slice(1))
    if (!hash) return
    if (hash.startsWith('rubrique-')) {
      const id = hash.slice('rubrique-'.length)
      if (tabs.some((t) => t.id === id)) setActive(id)
      return
    }
    const target = document.getElementById(hash)
    const panel = target?.closest<HTMLElement>('[data-rubrique]')
    if (target && panel?.dataset.rubrique) {
      setActive(panel.dataset.rubrique)
      // Défilement sous la barre de rubriques fixe (elle ne doit pas recouvrir le bloc visé)
      requestAnimationFrame(() => {
        // Hauteur de la barre de rubriques + sa position collante (barre du haut de 56 px sur smartphone)
        const nav = document.getElementById('dossier-rubriques')
        const offset = nav ? nav.getBoundingClientRect().height + (parseFloat(getComputedStyle(nav).top) || 0) : 0
        window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - offset - 16, behavior: 'smooth' })
      })
    }
  }, [tabs])

  useEffect(() => {
    openFromHash()
    window.addEventListener('hashchange', openFromHash)
    return () => window.removeEventListener('hashchange', openFromHash)
  }, [openFromHash])

  // Écrans moyens : la rubrique active reste visible dans la barre qui défile horizontalement
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-tab="${active}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [active])

  const index = Math.max(0, tabs.findIndex((t) => t.id === active))
  const badgeText = (t: DossierTab) => (t.badge !== undefined && t.badge !== null && t.badge !== '' && t.badge !== 0 ? ` (${t.badge})` : '')

  const choose = (id: string) => {
    setActive(id)
    history.replaceState(null, '', `#rubrique-${id}`)
    document.getElementById('dossier-rubriques')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div>
      {/* Sous la barre du haut de l'Admin sur smartphone (h-14), tout en haut sur grand écran */}
      <nav id="dossier-rubriques" aria-label="Rubriques du dossier" className="sticky top-24 z-20 -mx-4 scroll-mt-24 short:top-14 short:scroll-mt-14 md:scroll-mt-11 border-b border-gray-200 bg-cream-light/95 px-4 py-2 backdrop-blur md:top-11 md:-mx-8 md:px-8 print:hidden">
        {/* Smartphone : précédent / liste déroulante / suivant */}
        <div className="flex items-center gap-2 sm:hidden">
          <button type="button" onClick={() => choose(tabs[(index - 1 + tabs.length) % tabs.length].id)} aria-label="Rubrique précédente" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-ink">
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <label className="sr-only" htmlFor="dossier-rubrique-select">Rubrique</label>
          <select
            id="dossier-rubrique-select"
            value={active}
            onChange={(e) => choose(e.target.value)}
            className="h-10 min-w-0 flex-1 rounded-full border border-ink bg-ink px-4 text-sm font-semibold text-white"
          >
            {tabs.map((t) => (
              <option key={t.id} value={t.id} className="bg-white text-ink">{t.number} · {t.label}{badgeText(t)}</option>
            ))}
          </select>
          <button type="button" onClick={() => choose(tabs[(index + 1) % tabs.length].id)} aria-label="Rubrique suivante" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-ink">
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <ol ref={listRef} className="hidden gap-1.5 overflow-x-auto pb-1 sm:flex lg:flex-wrap lg:overflow-visible" role="tablist">
          {tabs.map((tab) => {
            const isActive = tab.id === active
            return (
              <li key={tab.id} data-tab={tab.id} className="shrink-0">
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`panneau-${tab.id}`}
                  onClick={() => choose(tab.id)}
                  className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                    isActive ? 'border-ink bg-ink text-white shadow' : 'border-gray-200 bg-white text-gray-700 hover:border-ink/40 hover:text-ink'
                  }`}
                >
                  <span className={`text-xs font-bold tabular-nums ${isActive ? 'text-accent-light' : 'text-accent'}`}>{tab.number}</span>
                  {tab.label}
                  {tab.badge !== undefined && tab.badge !== null && tab.badge !== '' && tab.badge !== 0 && (
                    <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${tab.tone === 'ok' ? 'bg-green-100 text-green-800' : 'bg-accent text-white'}`}>{tab.badge}</span>
                  )}
                </button>
              </li>
            )
          })}
        </ol>
      </nav>
      <div className="mt-6">
        {tabs.map((tab) => (
          <section
            key={tab.id}
            id={`panneau-${tab.id}`}
            role="tabpanel"
            data-rubrique={tab.id}
            aria-label={`${tab.number} ${tab.label}`}
            className={tab.id === active ? 'space-y-6' : 'hidden space-y-6 print:block'}
          >
            <h2 className="hidden text-xl font-bold text-gray-900 print:block">{tab.number} · {tab.label}</h2>
            {panels[tab.id]}
          </section>
        ))}
      </div>
    </div>
  )
}
