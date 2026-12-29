'use client'

import Link from 'next/link'
import { ArrowRight, CalendarDays, FileDown, FolderOpen, Heart, MapPin, MessageCircle, Phone } from 'lucide-react'
import { OFFICIAL_CONTACT, telHref, whatsappHref } from '@/lib/contact'
import { fill } from '@/lib/copy'
import { useCopy } from '@/lib/use-copy'
import type { TripView } from '@/lib/trip-companion-shared'
import { TestimonialForm } from './TestimonialForm'
import { TripChecklist } from './TripChecklist'

type Props = {
  trip: TripView
  locale: 'fr' | 'en' | 'it'
  /** Page de suivi : le lien vers cette même page n'est pas affiché */
  onTrackPage?: boolean
}

/** Le voyage du client, selon le moment : en préparation, avant le départ, pendant, après. */
export function TripCompanion({ trip, locale, onTrackPage = false }: Props) {
  const copy = useCopy('tripCompanion')
  const step = trip.phase === 'during' ? 1 : trip.phase === 'after' ? 2 : 0
  const title =
    trip.phase === 'during' && trip.dayNumber
      ? fill(copy.dayOf, { day: String(trip.dayNumber), total: String(trip.totalDays ?? trip.dayNumber) })
      : trip.phase === 'after'
        ? copy.afterTitle
        : trip.phase === 'before' && trip.daysLeft !== null
          ? trip.daysLeft === 0 ? copy.today : trip.daysLeft === 1 ? copy.tomorrowLeave : fill(copy.countdown, { days: String(trip.daysLeft) })
          : trip.phase === 'before' ? copy.confirmedNoDate : trip.status === 'DEVIS_ENVOYE' ? copy.quoteReady : copy.preparing
  const text =
    trip.phase === 'during' ? copy.duringText
      : trip.phase === 'after' ? copy.afterText
        : trip.phase === 'before' ? copy.beforeText
          : trip.status === 'DEVIS_ENVOYE' ? copy.quoteReadyText : copy.preparingText
  const message = fill(copy.whatsappText, { reference: trip.reference })
  const link = 'inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/15 bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:border-accent hover:text-accent'

  const stage = (label: string, day: { place: string; text: string }) => (
    <div className="rounded-2xl border border-ink/10 bg-white p-5">
      <p className="flex items-center gap-2 text-sm font-semibold text-accent"><MapPin className="h-4 w-4" aria-hidden="true" />{label}</p>
      <p className="mt-2 font-semibold text-ink">{day.place}</p>
      {day.text && <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink/75">{day.text}</p>}
    </div>
  )

  return (
    <article className="overflow-hidden rounded-3xl border border-ink/10 bg-cream-light text-left shadow-sm" data-testid="trip-companion" data-phase={trip.phase}>
      <div className="bg-[#13302A] p-6 text-white sm:p-8">
        <ol className="flex flex-wrap gap-2 text-xs font-semibold" aria-label={copy.steps}>
          {[copy.before, copy.during, copy.after].map((label, i) => (
            <li key={label} aria-current={i === step ? 'step' : undefined} className={`rounded-full px-3 py-1 ${i === step ? 'bg-white text-[#13302A]' : 'border border-white/30 text-white/80'}`}>{label}</li>
          ))}
        </ol>
        <h2 className="mt-5 font-sans text-2xl font-semibold text-white sm:text-3xl">{title}</h2>
        <p className="mt-2 max-w-2xl leading-7 text-white/85">{text}</p>
        <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/80">
          {trip.title && <span className="font-medium text-white">{trip.title}</span>}
          {trip.startText && (
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" aria-hidden="true" />{trip.startText}{trip.endText ? ` – ${trip.endText}` : ''}</span>
          )}
        </p>
      </div>

      <div className="space-y-4 p-5 sm:p-6">
        {trip.phase === 'before' && trip.depositDue && (
          <p className="rounded-2xl border border-accent/30 bg-accent/5 p-4 text-sm leading-6 text-ink">
            {fill(copy.depositDue, { amount: trip.depositDue })}{' '}
            {!onTrackPage && <a href={trip.trackHref} className="font-semibold text-accent underline underline-offset-4">{copy.depositHow}</a>}
          </p>
        )}
        {trip.today && stage(trip.phase === 'before' ? copy.firstStage : copy.stageToday, trip.today)}
        {trip.tomorrow && stage(copy.stageTomorrow, trip.tomorrow)}
        {trip.phase === 'during' && trip.today && <p className="text-xs leading-5 text-ink/70">{copy.stageNote}</p>}
        {trip.phase === 'before' && <TripChecklist />}

        <div className="flex flex-wrap gap-2">
          <a href={`${whatsappHref(OFFICIAL_CONTACT.whatsapp)}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className={link}><MessageCircle className="h-4 w-4" aria-hidden="true" />{copy.whatsapp}</a>
          {trip.phase !== 'after' && <a href={telHref(OFFICIAL_CONTACT.driverGuidePhone)} className={link}><Phone className="h-4 w-4" aria-hidden="true" />{copy.call}</a>}
          {trip.programmeHref && <a href={trip.programmeHref} target="_blank" rel="noopener" className={link}><FileDown className="h-4 w-4" aria-hidden="true" />{copy.programme}</a>}
          {!onTrackPage && <a href={trip.trackHref} className={link}><FolderOpen className="h-4 w-4" aria-hidden="true" />{trip.status === 'DEVIS_ENVOYE' ? copy.openQuote : copy.documents}</a>}
          {trip.phase === 'before' && <Link href={`/${locale}/trip-guidelines`} className={link}><ArrowRight className="h-4 w-4" aria-hidden="true" />{copy.advice}</Link>}
          {trip.phase === 'after' && (
            <>
              {!trip.testimonial && <Link href={`/${locale}/compte`} className={link}><Heart className="h-4 w-4" aria-hidden="true" />{copy.testimonial}</Link>}
              <Link href={`/${locale}/tour-ideas`} className={link}><ArrowRight className="h-4 w-4" aria-hidden="true" />{copy.nextTrip}</Link>
            </>
          )}
        </div>
        {trip.programmeHref && trip.phase !== 'after' && <p className="text-xs leading-5 text-ink/70">{copy.offlineTip}</p>}
      </div>

      {/* Voyage confirmé (avant, pendant ou après) : le voyageur écrit son témoignage ici ; il est relu dans l'Admin avant de paraître. */}
      {trip.testimonial && (
        <section aria-label={copy.testimonialTitle} data-testid="trip-testimonial">
          <div className="border-t border-ink/10 px-5 pt-5 sm:px-6">
            <h3 className="flex items-center gap-2 font-sans text-lg font-semibold text-ink"><Heart className="h-5 w-5 text-accent" aria-hidden="true" />{copy.testimonialTitle}</h3>
            <p className="mb-4 mt-1 text-sm leading-6 text-ink/75">{trip.phase === 'after' ? copy.testimonialAfter : copy.testimonialBefore}</p>
          </div>
          <TestimonialForm locale={locale} reference={trip.reference} status={trip.testimonial.status} defaults={trip.testimonial.defaults} />
        </section>
      )}
    </article>
  )
}
