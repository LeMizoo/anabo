import { getTranslations } from 'next-intl/server'
import { AccentTitle } from '@/components/ui/AccentTitle'

/** Parcours du circuit : étapes numérotées reliées par une ligne (défilement horizontal sur mobile). */
export async function RouteTimeline({ stops, id }: { stops: string[]; id?: string }) {
  const [t, tour] = await Promise.all([getTranslations('circuitPage'), getTranslations('tourIdeas')])
  if (stops.length < 2) return null

  return (
    <section id={id} className="scroll-mt-40 py-14 md:py-20">
      <div className="container-custom">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow">{t('routeEyebrow')}</p>
            <h2 className="mt-3 text-[clamp(1.9rem,4vw,3rem)] font-light">
              <AccentTitle text={t('routeTitle')} />
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-6 text-ink/60 md:text-right">{tour('suggestedRoute')}</p>
        </div>

        <div className={`route-scroll mt-10 snap-x overflow-x-auto pb-4 ${stops.length > 8 ? '[mask-image:linear-gradient(to_right,black_88%,transparent)]' : ''}`}>
        <ol
          className="relative flex w-max min-w-full"
          aria-label={tour('itinerary')}
          style={{ ['--route-end' as string]: `calc(100% - 100% / ${stops.length} + 0.75rem)`, ['--route-duration' as string]: `${Math.max(6, stops.length * 1.4)}s` }}
        >
          {/* Point qui parcourt la route d'une étape à l'autre */}
          <span aria-hidden="true" className="route-traveller pointer-events-none absolute top-[0.75rem] z-[5] h-3 w-3 rounded-full bg-accent shadow-[0_0_0_6px_rgba(210,84,15,0.18)] motion-reduce:hidden" />
          {stops.map((stop, index) => (
            <li
              key={`${stop}-${index}`}
              className="reveal-up group relative min-w-[9.5rem] flex-1 snap-start pr-6"
              style={{ animationDelay: `${Math.min(index, 10) * 70}ms` }}
            >
              {index < stops.length - 1 && (
                <span aria-hidden="true" className="absolute left-11 right-2 top-[1.05rem] border-t-2 border-dashed border-accent/50" />
              )}
              <span className="relative z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-accent/40 bg-cream-light text-xs font-semibold text-accent transition group-hover:scale-110 group-hover:bg-accent group-hover:text-white">
                {String(index + 1).padStart(2, '0')}
              </span>
              <p className="mt-4 text-base leading-snug text-ink">{stop}</p>
            </li>
          ))}
        </ol>
        </div>
      </div>
    </section>
  )
}
