import Image from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { CircuitSeasonMarks } from '@/components/ui/SeasonMark'
import type { CircuitBestSeason } from '@/lib/circuit-seasons'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { CardSlideshow, type SlideImage } from '@/components/ui/CardSlideshow'

type Props = {
  href: string
  title: string
  imageUrl?: string | null
  imageAlt?: string
  /** Petites pastilles sur la photo (durée, distance…) */
  badges?: (string | null | undefined)[]
  /** Accroche mise en avant (pastille orange) */
  tagline?: string | null
  /** Numéro affiché au-dessus du titre (01, 02…) */
  index?: number
  summary?: string | null
  actionLabel: string
  /** Contenu ajouté sous la carte (ex. carte de l'itinéraire) */
  footer?: ReactNode
  placeholder?: ReactNode
  external?: boolean
  sizes?: string
  /** Photos du diaporama (galerie du circuit) ; la première remplace l’image principale */
  slides?: SlideImage[]
  slideshow?: { interval?: number; showArrows?: boolean; showDots?: boolean; labels?: { previous: string; next: string; goTo: string } }
  /** Pastille de réduction, ex. « −15 % » */
  promoBadge?: string | null
  /** Pastille « Circuit de l’année 2027 » */
  highlightBadge?: string | null
  /** Pastille « Bientôt » (circuit en préparation) */
  soonBadge?: string | null
  /** Période idéale du circuit (ligne sous la photo, avec repères de couleur) */
  seasonBadge?: { season: CircuitBestSeason; label: string; title: string } | null
}

/**
 * Carte « voyage » de la charte : grande photo arrondie, titre sur la photo,
 * pastilles d'informations, bouton rond qui pivote au survol, résumé et lien en dessous.
 */
export function TripCard({
  href,
  title,
  imageUrl,
  imageAlt,
  badges = [],
  tagline,
  index,
  summary,
  actionLabel,
  footer,
  placeholder,
  external,
  sizes = '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
  slides,
  slideshow,
  promoBadge,
  highlightBadge,
  soonBadge,
  seasonBadge,
}: Props) {
  const linkProps = external ? { target: '_blank', rel: 'noopener noreferrer' } : {}
  const shownBadges = badges.filter(Boolean) as string[]

  return (
    <article className="group flex min-w-0 flex-col">
      <Link
        href={href}
        {...linkProps}
        className="relative block aspect-[4/5] overflow-hidden rounded-[2rem] bg-cream shadow-[0_30px_60px_-35px_rgba(19,48,42,0.6)] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4"
      >
        {slides && slides.length > 1 ? (
          <CardSlideshow images={slides} sizes={sizes} {...slideshow} />
        ) : imageUrl ? (
          <Image
            src={imageUrl}
            alt={imageAlt || title}
            fill
            sizes={sizes}
            className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.06]"
          />
        ) : (
          placeholder
        )}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1F1A]/90 via-[#0B1F1A]/15 to-transparent" />
        {tagline && <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-2/5 bg-gradient-to-b from-[#0B1F1A]/75 via-[#0B1F1A]/35 to-transparent" />}

        {(shownBadges.length > 0 || tagline || promoBadge || highlightBadge || soonBadge) && (
          <div className="absolute inset-x-4 top-4 z-[2] flex flex-wrap items-start gap-2">
            {soonBadge && (
              <span className="rounded-full bg-cream-light/95 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink shadow-sm">{soonBadge}</span>
            )}
            {highlightBadge && (
              <span className="rounded-full bg-ink px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-white">★ {highlightBadge}</span>
            )}
            {promoBadge && (
              <span className="rounded-full bg-accent px-3 py-1 text-[0.75rem] font-bold text-white shadow">{promoBadge}</span>
            )}
            {shownBadges.map((badge) => (
              <span key={badge} className="rounded-full bg-cream-light/90 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink backdrop-blur-sm">
                {badge}
              </span>
            ))}
            {tagline && (
              // Petit titre du circuit : même serif italique que la fin des grands titres (« Beyond the classic »)
              <span className="title-accent ml-auto max-w-[62%] text-balance text-right text-[1.45rem] leading-[1.1] !text-accent-light [text-shadow:0_1px_10px_rgba(11,31,26,0.75)] sm:text-[1.6rem]">
                {tagline}
              </span>
            )}
          </div>
        )}

        <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4 sm:inset-x-6 sm:bottom-6">
          <div className="min-w-0">
            {typeof index === 'number' && (
              <p aria-hidden="true" className="font-accent text-lg italic text-accent-light">
                {String(index + 1).padStart(2, '0')}
              </p>
            )}
            <h2 className="mt-1 text-[clamp(1.5rem,2.4vw,2rem)] font-light leading-[1.1] text-white [&_.title-accent]:text-accent-light">
              <AccentTitle text={title} />
            </h2>
          </div>
          <span
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-ink transition-all duration-500 group-hover:rotate-45 group-hover:bg-accent group-hover:text-white"
          >
            <ArrowUpRight className="h-5 w-5" />
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col px-2 pt-5">
        {/* Période idéale du circuit (tous les circuits peuvent se faire toute l'année) : sous la photo, en entier */}
        {seasonBadge && (
          <p title={seasonBadge.title} className="mb-2 flex items-start gap-2 text-sm font-semibold leading-5 text-ink">
            <CircuitSeasonMarks season={seasonBadge.season} className="mt-1.5" />
            <span>{seasonBadge.label}</span>
          </p>
        )}
        {summary && <p className="line-clamp-3 leading-7 text-ink/70">{summary}</p>}
        <Link
          href={href}
          {...linkProps}
          tabIndex={-1}
          className="mt-4 inline-flex w-fit items-center gap-2 border-b border-ink/20 pb-1 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
        >
          <LinkIcon href={href} label={actionLabel} />
          {actionLabel}
        </Link>
        {footer}
      </div>
    </article>
  )
}
