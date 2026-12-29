'use client'

import Link from 'next/link'
import { ArrowRight, Compass, Heart, Luggage } from 'lucide-react'
import { useCopy } from '@/lib/use-copy'
import { TripChecklist } from './TripChecklist'

/** Sans voyage en cours : ce que My Way apporte avant, pendant et après, et la liste de préparation. */
export function TripPhases({ locale }: { locale: 'fr' | 'en' | 'it' }) {
  const copy = useCopy('tripCompanion')
  const phases = [
    { Icon: Luggage, title: copy.before, text: copy.phaseBefore, href: `/${locale}/trip-guidelines`, cta: copy.advice },
    { Icon: Compass, title: copy.during, text: copy.phaseDuring },
    { Icon: Heart, title: copy.after, text: copy.phaseAfter },
  ]
  return (
    <section aria-labelledby="trip-phases-title" data-testid="trip-phases">
      <h2 id="trip-phases-title" className="font-sans text-xl font-semibold text-ink">{copy.phasesTitle}</h2>
      <ul className="mt-4 grid gap-3 md:grid-cols-3">
        {phases.map(({ Icon, title, text, href, cta }) => (
          <li key={title} className="flex flex-col rounded-2xl border border-ink/10 bg-white p-5">
            <Icon className="h-6 w-6 text-accent" aria-hidden="true" />
            <h3 className="mt-3 font-sans font-semibold text-ink">{title}</h3>
            <p className="mt-2 text-sm leading-6 text-ink/75">{text}</p>
            {href && <Link href={href} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent underline underline-offset-4">{cta}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>}
          </li>
        ))}
      </ul>
      <div className="mt-3"><TripChecklist /></div>
    </section>
  )
}
