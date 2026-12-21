import { CalendarDays, CloudSun, MapPinned, Route, UserRound } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import type { Locale } from '@/lib/i18n'
import { circuitSeasonInfo, circuitSeasonTexts } from '@/lib/circuit-seasons'
import { getCatalog } from '@/lib/content'

type Props = {
  duration: { minDays: number; maxDays: number } | null
  dayCount: number
  stops: string[]
  slug: string
  locale: Locale
}

/** Bandeau des repères du circuit, posé à cheval sur le bas du hero. */
export async function CircuitFacts({ duration, dayCount, stops, slug, locale }: Props) {
  const [t, catalog] = await Promise.all([getTranslations('circuitPage'), getCatalog()])
  const seasonTitle = circuitSeasonTexts(catalog, locale).title
  const season = circuitSeasonInfo(catalog, slug, locale)
  const facts = [
    duration
      ? {
          icon: CalendarDays,
          label: t('duration'),
          value: duration.minDays === duration.maxDays ? t('durationDays', { days: duration.minDays }) : t('durationRange', { min: duration.minDays, max: duration.maxDays }),
        }
      : dayCount > 0
        ? { icon: CalendarDays, label: t('programme'), value: t('programmeValue', { count: dayCount }) }
        : null,
    stops.length > 1 ? { icon: Route, label: t('stops'), value: t('stopsValue', { count: stops.length }) } : null,
    stops.length > 1 ? { icon: MapPinned, label: t('route'), value: `${stops[0]} → ${stops[stops.length - 1]}`, wide: true } : null,
    { icon: UserRound, label: t('formula'), value: t('formulaValue'), wide: true },
    { icon: CloudSun, label: seasonTitle, value: season.label, detail: season.why, wide: true },
  ].filter((fact): fact is NonNullable<typeof fact> => fact !== null)

  return (
    <div className="container-custom relative z-20 -mt-10 md:-mt-12">
      <dl className={`reveal-up grid grid-cols-2 gap-px overflow-hidden rounded-[1.75rem] bg-ink/10 shadow-[0_24px_60px_-30px_rgba(19,48,42,0.45)] ring-1 ring-ink/5 ${facts.length >= 5 ? 'lg:grid-cols-5' : facts.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
        {facts.map((fact) => (
          // dt et dd directement dans chaque groupe (liste de définitions valide) ; l'icône est posée à gauche, dans le dt.
          <div
            key={fact.label}
            className={`relative min-w-0 bg-white p-4 pl-[3.625rem] sm:p-5 sm:pl-[4.25rem] md:p-6 md:pl-[4.5rem] ${fact.wide ? 'col-span-2 lg:col-span-1' : ''}`}
          >
            {/* Espacement des lettres réduit sur smartphone : les libellés ne se coupent plus (« PROGRAMME ») */}
            <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.1em] text-ink/70 sm:text-[0.68rem] sm:tracking-[0.22em]">
              <span aria-hidden="true" className="absolute left-4 top-[1.125rem] inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent/10 text-accent sm:left-5 sm:top-[1.375rem] sm:h-9 sm:w-9 md:left-6 md:top-[1.625rem]">
                <fact.icon className="h-4 w-4" />
              </span>
              {fact.label}
            </dt>
            <dd className="mt-1 text-[0.95rem] leading-snug text-ink md:text-base">
              {fact.value}
              {'detail' in fact && fact.detail && <span className="mt-1 block text-[0.8rem] leading-snug text-ink/65">{fact.detail}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
