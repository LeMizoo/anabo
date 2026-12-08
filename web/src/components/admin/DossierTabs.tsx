'use client'

import { useCallback, useEffect, useState } from 'react'

export type DossierTab = { id: string; number: string; label: string; badge?: string | number | null; tone?: 'alert' | 'ok' | null }

/**
 * Rubriques de la fiche d'une demande. Toutes les rubriques restent dans la page (formulaires conservés,
 * impression complète) ; une seule est affichée à l'écran.
 * Liens directs : #rubrique-<id> ouvre une rubrique ; une ancre existante (#paiements, #documents, #affectation…)
 * ouvre la rubrique qui la contient puis fait défiler jusqu'à elle.
 */
export function DossierTabs({ tabs, panels, initial }: { tabs: DossierTab[]; panels: Record<string, React.ReactNode>; initial: string }) {
  const [active, setActive] = useState(initial)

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
        const navHeight = document.getElementById('dossier-rubriques')?.getBoundingClientRect().height ?? 0
        window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - navHeight - 16, behavior: 'smooth' })
      })
    }
  }, [tabs])

  useEffect(() => {
    openFromHash()
    window.addEventListener('hashchange', openFromHash)
    return () => window.removeEventListener('hashchange', openFromHash)
  }, [openFromHash])

  const choose = (id: string) => {
    setActive(id)
    history.replaceState(null, '', `#rubrique-${id}`)
    document.getElementById('dossier-rubriques')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div>
      <nav id="dossier-rubriques" aria-label="Rubriques du dossier" className="sticky top-0 z-20 -mx-4 scroll-mt-0 border-b border-gray-200 bg-cream-light/95 px-4 py-2 backdrop-blur md:-mx-8 md:px-8 print:hidden">
        <ol className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible" role="tablist">
          {tabs.map((tab) => {
            const isActive = tab.id === active
            return (
              <li key={tab.id} className="shrink-0">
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
