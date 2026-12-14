'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { HelpCircle, Sparkles } from 'lucide-react'
import { freshNews, GUIDE_SEEN_EVENT, guideByKey, guideKeyForPath, guideSeenStorageKey, newsVersion } from '@/lib/admin-guides'

const formatNewsDate = (date: string) => new Date(`${date}T12:00:00+03:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

/**
 * Guide repliable en haut de chaque page de l'Admin (fermé par défaut), d'après l'adresse ouverte.
 * Quand la page a changé (guide.news), une pastille « Nouveau » s'affiche jusqu'à l'ouverture du guide
 * (mémorisée sur l'appareil), et les nouveautés apparaissent en tête du guide.
 */
export function AdminPageGuide({ role }: { role: string }) {
  const pathname = usePathname()
  const key = guideKeyForPath(pathname || '', role)
  const guide = key ? guideByKey(key) : null
  const news = freshNews(guide)
  const [unseen, setUnseen] = useState(false)

  useEffect(() => {
    if (!key || !news) return setUnseen(false)
    try {
      setUnseen(localStorage.getItem(guideSeenStorageKey(key)) !== newsVersion(news))
    } catch {
      setUnseen(false)
    }
  }, [key, news])

  if (!guide || !key) return null

  const markSeen = (open: boolean) => {
    if (!open || !news || !unseen) return
    try {
      localStorage.setItem(guideSeenStorageKey(key), newsVersion(news))
    } catch {}
    setUnseen(false)
    window.dispatchEvent(new Event(GUIDE_SEEN_EVENT))
  }

  return (
    <details
      key={pathname}
      onToggle={(event) => markSeen((event.currentTarget as HTMLDetailsElement).open)}
      className={`group mx-auto mb-5 max-w-7xl rounded-xl border text-sm text-blue-950 print:hidden ${unseen ? 'border-orange-300 bg-orange-50/70' : 'border-blue-100 bg-blue-50/60'}`}
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 font-semibold">
        <HelpCircle className="h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
        <span className="flex-1">
          Guide de la page : {guide.title}
          {unseen && (
            <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-orange-600 px-2 py-0.5 align-middle text-[11px] font-semibold text-white">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Nouveau
            </span>
          )}
        </span>
        <span className="text-xs font-medium text-blue-700 group-open:hidden">{unseen ? 'Voir les nouveautés' : 'Afficher'}</span>
        <span className="hidden text-xs font-medium text-blue-700 group-open:inline">Masquer</span>
        <span aria-hidden="true" className="text-blue-700 transition group-open:rotate-180">▾</span>
      </summary>
      <div className="border-t border-blue-100 px-4 pb-4 pt-3">
        {news && (
          <div className="mb-3 rounded-lg border border-orange-200 bg-white px-3 py-2">
            <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-orange-800">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Nouveautés du {formatNewsDate(news.date)}
            </h2>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-gray-800">
              {news.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-blue-900">{guide.intro}</p>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          {guide.sections.map((section) => (
            <div key={section.heading}>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-blue-800">{section.heading}</h2>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-blue-950/90">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </details>
  )
}
