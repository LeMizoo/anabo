import Link from 'next/link'
import { Compass } from 'lucide-react'
import type { Locale } from '@/lib/i18n'
import type { ShortEscape } from '@/lib/short-escapes'
import { QuoteRow } from '@/components/ui/QuoteRow'

/*
 * Carte d'une escapade de quelques jours (src/lib/short-escapes.ts) : profil du chauffeur-guide
 * et Idées de circuits. Programme jour par jour repliable, demande de devis avec l'escapade préremplie.
 */
const COPY = {
  fr: { label: 'Escapade de quelques jours', days: 'Le programme jour par jour', cta: 'Demander cette escapade' },
  en: { label: 'A few days’ escape', days: 'Day-by-day programme', cta: 'Ask for this trip' },
  it: { label: 'Fuga di qualche giorno', days: 'Il programma giorno per giorno', cta: 'Chiedete questa fuga' },
}

export function EscapeCard({ escape, locale, showLabel = false, className = '' }: { escape: ShortEscape; locale: Locale; showLabel?: boolean; className?: string }) {
  const t = COPY[locale]
  return (
    <article className={`flex flex-col rounded-[2rem] border border-ink/10 bg-white p-6 md:p-7 ${className}`}>
      {showLabel && (
        <p className="mb-3 inline-flex items-center gap-1.5 self-start rounded-full bg-ink px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-wider text-white">
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          {t.label}
        </p>
      )}
      <p className="text-xs font-semibold uppercase tracking-wider text-accent">{escape.when[locale]}</p>
      <h3 className="mt-2 font-caflisch text-2xl font-normal leading-tight text-[#13302A]">{escape.title[locale]}</h3>
      <p className="mt-1 text-sm font-medium text-ink/70">{escape.length[locale]}</p>
      <p className="mt-3 text-sm leading-6 text-ink/80">{escape.summary[locale]}</p>
      {escape.days.length > 0 && (
        <details className="group mt-4 rounded-2xl border border-ink/10 bg-cream/50 px-4 py-3">
          <summary className="cursor-pointer list-none text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
            <span className="mr-1 inline-block transition-transform group-open:rotate-90" aria-hidden="true">›</span>
            {t.days}
          </summary>
          <ol className="mt-3 space-y-2.5">
            {escape.days.map((day) => (
              <li key={day.fr} className="text-[0.85rem] leading-6 text-ink/80">{day[locale]}</li>
            ))}
          </ol>
        </details>
      )}
      <div className="mt-auto pt-6">
        <QuoteRow locale={locale}>
          <Link href={`/${locale}/contact?escapade=${encodeURIComponent(escape.title[locale])}`} className="btn-ink min-w-0 flex-1 sm:flex-initial">
            {t.cta}
          </Link>
        </QuoteRow>
      </div>
    </article>
  )
}
