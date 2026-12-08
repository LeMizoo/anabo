'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'

const LABELS = {
  fr: { more: '… Lire la suite', less: 'Réduire' },
  en: { more: '… Read more', less: 'Show less' },
  it: { more: '… Continua a leggere', less: 'Riduci' },
}

/**
 * Texte long replié : on affiche le début avec un fondu, puis « … Lire la suite » déplie tout.
 * Rien ne change pour un texte court. À l'impression, tout le texte est affiché.
 */
export function ReadMore({ children, locale, collapsedHeight = 300 }: { children: React.ReactNode; locale: string; collapsedHeight?: number }) {
  const l = LABELS[(locale === 'en' || locale === 'it' ? locale : 'fr') as keyof typeof LABELS]
  const ref = useRef<HTMLDivElement>(null)
  const [overflowing, setOverflowing] = useState(false)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    // Repli seulement si le texte dépasse nettement la hauteur visible (évite de cacher deux lignes)
    const measure = () => setOverflowing(el.scrollHeight > collapsedHeight + 120)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [collapsedHeight])

  const collapsed = overflowing && !expanded
  return (
    <div>
      <div
        ref={ref}
        className="relative overflow-hidden print:!max-h-none"
        // Fondu par masque : s'adapte au fond de la section (blanc, crème, sombre)
        style={collapsed ? { maxHeight: collapsedHeight, maskImage: 'linear-gradient(to bottom, #000 65%, transparent)', WebkitMaskImage: 'linear-gradient(to bottom, #000 65%, transparent)' } : undefined}
      >
        {children}
      </div>
      {overflowing && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent underline-offset-4 hover:underline print:hidden"
        >
          {expanded ? l.less : l.more}
          <ChevronDown className={`h-4 w-4 transition ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
