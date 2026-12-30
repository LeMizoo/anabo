'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { ChevronUp, HelpCircle, Sparkles } from 'lucide-react'
import { freshNews, GUIDE_SEEN_EVENT, guideByKey, guideKeyForPath, guideSeenStorageKey, newsVersion } from '@/lib/admin-guides'
import { formsForPage } from '@/lib/admin-forms'
import { AdminFormHelp } from '@/components/admin/AdminFormHelp'
import { noBreak } from '@/lib/typography'

const formatNewsDate = (date: string, lang: 'fr' | 'en') => new Date(`${date}T12:00:00+03:00`).toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

/**
 * Guide repliable en haut de chaque page de l'Admin (fermé par défaut), d'après l'adresse ouverte.
 * Quand la page a changé (guide.news), une pastille « Nouveau » s'affiche jusqu'à l'ouverture du guide
 * (mémorisée sur l'appareil), et les nouveautés apparaissent en tête du guide.
 * « Afficher le guide » en haut, « Masquer le guide » en haut et à la fin : on sait toujours où le guide s'arrête.
 * Les formulaires de la page y sont expliqués champ par champ (admin-forms.ts), un seul ouvert à la fois.
 */
export function AdminPageGuide({ role, lang = 'fr' }: { role: string; lang?: 'fr' | 'en' }) {
  const t = (fr: string, en: string) => (lang === 'en' ? en : noBreak(fr))
  const pathname = usePathname()
  const key = guideKeyForPath(pathname || '', role)
  const guide = key ? guideByKey(key) : null
  const news = freshNews(guide)
  const forms = key ? formsForPage(key, role) : []
  const [unseen, setUnseen] = useState(false)
  const detailsRef = useRef<HTMLDetailsElement>(null)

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

  // Fin du guide : le referme et ramène à son titre, pour reprendre la lecture de la page
  const closeGuide = () => {
    const el = detailsRef.current
    if (!el) return
    el.open = false
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }

  return (
    <details
      ref={detailsRef}
      key={pathname}
      onToggle={(event) => markSeen((event.currentTarget as HTMLDetailsElement).open)}
      className={`group mx-auto mb-5 max-w-7xl rounded-xl border text-sm text-blue-950 print:hidden open:border-2 open:border-blue-300 open:shadow-sm ${unseen ? 'border-orange-300 bg-orange-50/70' : 'border-blue-100 bg-blue-50/60'}`}
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 font-semibold">
        <HelpCircle className="h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
        <span className="flex-1">
          {t('Guide de la page :', 'Page guide:')} {guide.title}
          {unseen && (
            <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-orange-600 px-2 py-0.5 align-middle text-[11px] font-semibold text-white">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {t('Nouveau', 'New')}
            </span>
          )}
        </span>
        <span className="rounded-md border border-blue-200 bg-white px-2 py-0.5 text-xs font-semibold text-blue-800 group-open:hidden">{unseen ? t('Voir les nouveautés', 'See what’s new') : t('Afficher le guide', 'Show the guide')}</span>
        <span className="hidden rounded-md border border-blue-200 bg-white px-2 py-0.5 text-xs font-semibold text-blue-800 group-open:inline">{t('Masquer le guide', 'Hide the guide')}</span>
        <span aria-hidden="true" className="text-blue-700 transition group-open:rotate-180">▾</span>
      </summary>
      <div className="border-t border-blue-100 px-4 pb-4 pt-3">
        {news && (
          <div className="mb-3 rounded-lg border border-orange-200 bg-white px-3 py-2">
            <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-orange-800">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Nouveautés du', 'What’s new,')} {formatNewsDate(news.date, lang)}
            </h2>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-gray-800">
              {news.items.map((item) => (
                <li key={item}>{noBreak(item)}</li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-blue-900">{noBreak(guide.intro)}</p>
        {forms.length > 0 && (
          <section aria-labelledby="guide-formulaires" className="mt-3 rounded-lg border border-blue-200 bg-white/80 p-3">
            <h2 id="guide-formulaires" className="text-xs font-semibold uppercase tracking-wide text-blue-800">
              {forms.length > 1 ? t('Remplir les formulaires de cette page', 'Filling in the forms on this page') : t('Remplir le formulaire de cette page', 'Filling in the form on this page')}
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-blue-950/90">
              {t('Un champ marqué « obligatoire » est à remplir, les autres peuvent rester vides. Si une valeur est refusée, la raison s’affiche et ce que vous avez tapé reste à l’écran.', 'A field marked “required” must be filled in, the others can stay empty. If a value is refused, the reason is shown and what you typed stays on screen.')}
            </p>
            <div className="mt-2 grid items-start gap-2 md:grid-cols-2">
              {forms.map((form) => <AdminFormHelp key={form.id} form={form} lang={lang} here open={forms.length === 1} group={forms.length > 1 ? 'formulaires-de-la-page' : undefined} />)}
            </div>
          </section>
        )}
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          {guide.sections.map((section) => (
            <div key={section.heading}>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-blue-800">{section.heading}</h2>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-blue-950/90">
                {section.items.map((item) => (
                  <li key={item}>{noBreak(item)}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-blue-200 pt-3">
          <span className="text-xs text-blue-800/80">{t('Fin du guide', 'End of the guide')}</span>
          <button type="button" onClick={closeGuide} className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            {t('Masquer le guide', 'Hide the guide')}
          </button>
        </div>
      </div>
    </details>
  )
}
