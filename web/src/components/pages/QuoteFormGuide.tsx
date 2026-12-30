/**
 * En haut de la fenêtre « Demande de devis » : un mot personnel de Vonjy avec sa photo, pour que la demande parte vers
 * quelqu'un, puis le guide repliable. Les étapes viennent du formulaire (ContactForm) : mêmes titres, mêmes numéros,
 * et des explications adaptées à la prestation choisie (circuit, location avec chauffeur, transfert).
 */
import Image from 'next/image'
import Link from 'next/link'
import { BOOK_PATH } from '@/lib/book-label'
import { fill } from '@/lib/copy'
import { noBreak } from '@/lib/typography'
import { useCopy } from '@/lib/use-copy'
import { FormGuide, type GuideStep } from './FormGuide'

export type QuoteStepKey = 'service' | 'wishes' | 'circuit' | 'dates' | 'participants' | 'vehicle' | 'amount' | 'booking'

/** Ancre d'une rubrique de la demande de devis (posée par FormStep dans ContactForm). */
export const quoteStepId = (key: QuoteStepKey) => `devis-${key}`

type Props = {
  locale: string
  service: 'CIRCUIT' | 'LOCATION_CHAUFFEUR' | 'TRANSFERT'
  steps: { key: QuoteStepKey; n: number; title: string }[]
  /** Faux quand la liste des véhicules est indisponible : le formulaire n'en demande alors pas */
  vehicleRequired: boolean
}

export function QuoteFormGuide({ locale, service, steps, vehicleRequired }: Props) {
  const g = useCopy('quoteFormGuide')
  const h = useCopy('quoteFormHello')
  const form = useCopy('contactFormExtra')
  const prefs = useCopy('tripPreferencesUi')
  const custom = useCopy('customQuoteForm')
  const rental = service === 'LOCATION_CHAUFFEUR'
  const transfer = service === 'TRANSFERT'

  const text: Record<QuoteStepKey, string> = {
    service: transfer ? `${g.service} ${g.service_transfer}` : g.service,
    wishes: rental ? g.wishes_rental : fill(g.wishes, { button: prefs.suggest_button }),
    circuit: g.circuit,
    dates: fill(transfer ? g.dates_transfer : rental ? g.dates_rental : g.dates, { box: form.datesOpen }),
    participants: g.participants,
    vehicle: rental ? g.vehicle : `${g.vehicle} ${g.vehicle_circuit}`,
    amount: rental ? g.amount_rental : g.amount,
    booking: g.booking,
  }
  const need: Record<QuoteStepKey, GuideStep['need']> = {
    service: 'required',
    wishes: 'optional',
    circuit: 'required',
    dates: 'required',
    participants: 'check',
    vehicle: vehicleRequired ? 'required' : 'optional',
    amount: 'auto',
    booking: 'required',
  }

  return (
    <>
      <div className="mb-4 flex items-start gap-3 rounded-2xl bg-[#F6F1E9] p-3 text-left">
        <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2 ring-white">
          {/* Recadrage sur le visage de Vonjy (même réglage que la fiche circuit) */}
          <Image src="/sary/vonjy-accueil.jpeg" alt="" fill sizes="160px" className="object-cover" style={{ objectPosition: '23% 60%', transform: 'scale(3.2)', transformOrigin: '5% 63%' }} />
        </span>
        <span className="min-w-0 text-sm leading-5 text-[#13302A]">
          <span className="block font-semibold">{h.name}</span>
          <span className="block text-[#13302A]/80">{h.text}</span>
        </span>
      </div>
      <FormGuide title={g.title} intro={g.intro} after={g.after} steps={steps.map(({ key, n, title }) => ({ id: quoteStepId(key), n, title, text: text[key], need: need[key] }))}>
        <p>
          {noBreak(g.custom)}{' '}
          <Link href={`/${locale}${BOOK_PATH}`} className="font-semibold text-[#13302A] underline underline-offset-4">{custom.trip}</Link>
        </p>
      </FormGuide>
    </>
  )
}
