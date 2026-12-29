import 'server-only'
import { prisma } from '@/lib/prisma'
import type { QuoteRequest } from '@/generated/prisma/client'
import type { Locale } from '@/lib/i18n'
import type { TripPhase, TripView } from '@/lib/trip-companion-shared'
import { formatTripDate } from '@/lib/datetime'
import { madagascarToday } from '@/lib/quote-expiry'
import { depositAmount, formatAmount, getPaymentSettings } from '@/lib/payment-settings'
import { loadQuoteProgramme } from '@/lib/quote-programme'
import { signQuoteToken } from '@/lib/quote-token'
import { tripLastDay } from '@/lib/trip-status'
import { canWriteTestimonial, getTripTestimonials } from '@/lib/customer-testimonials'

const DAY = 86_400_000

type TripQuote = Pick<
  QuoteRequest,
  'id' | 'reference' | 'status' | 'circuitTitle' | 'startDate' | 'endDate' | 'acceptedStartDate' | 'acceptedEndDate' | 'selectedDurationDays' | 'quoteTotalAmount' | 'quoteCurrency' | 'depositPaidAt' | 'balancePaidAt'
>

/** Moment du voyage, à la date de Madagascar. Sans confirmation, le voyage est encore en préparation. */
export function tripMoment(q: Pick<TripQuote, 'status' | 'startDate' | 'endDate' | 'acceptedStartDate' | 'acceptedEndDate' | 'selectedDurationDays'>, now = new Date()) {
  const start = q.startDate || q.acceptedStartDate
  const end = tripLastDay(q)
  const today = madagascarToday(now).getTime()
  const daysLeft = start ? Math.round((start.getTime() - today) / DAY) : null
  let phase: TripPhase = 'plan'
  if (q.status === 'CONFIRME') phase = !start || !end || today < start.getTime() ? 'before' : today <= end.getTime() ? 'during' : 'after'
  return {
    phase,
    start,
    end,
    daysLeft: daysLeft !== null && daysLeft >= 0 ? daysLeft : null,
    dayNumber: phase === 'during' && daysLeft !== null ? 1 - daysLeft : null,
    totalDays: start && end ? Math.round((end.getTime() - start.getTime()) / DAY) + 1 : null,
  }
}

export async function tripView(q: TripQuote, locale: Locale, now = new Date()): Promise<TripView> {
  const m = tripMoment(q, now)
  const [{ programme }, payment] = await Promise.all([loadQuoteProgramme(q.id), getPaymentSettings()])
  const days = programme?.sharedWithClient ? programme.days : []
  const step = (index: number) => {
    const d = days[index]
    return d ? { place: d.place, text: d.text } : null
  }
  const token = encodeURIComponent(signQuoteToken(q.id))
  const ref = encodeURIComponent(q.reference)
  const deposit = q.status === 'CONFIRME' && !q.depositPaidAt && !q.balancePaidAt ? depositAmount(q.quoteTotalAmount, payment.depositPercent) : null
  return {
    reference: q.reference,
    title: q.circuitTitle,
    phase: m.phase,
    status: q.status,
    startText: m.start ? formatTripDate(m.start, locale) : null,
    endText: m.end && q.status === 'CONFIRME' ? formatTripDate(m.end, locale) : q.endDate ? formatTripDate(q.endDate, locale) : null,
    daysLeft: m.daysLeft,
    dayNumber: m.dayNumber,
    totalDays: m.totalDays,
    today: m.phase === 'during' && m.dayNumber ? step(m.dayNumber - 1) : m.phase === 'before' ? step(0) : null,
    tomorrow: m.phase === 'during' && m.dayNumber ? step(m.dayNumber) : null,
    programmeHref: days.length ? `/api/devis-pdf?ref=${ref}&token=${token}&type=programme` : null,
    trackHref: `/${locale}/devis/${ref}?token=${token}`,
    depositDue: deposit ? formatAmount(deposit, q.quoteCurrency, locale === 'en' ? 'en-GB' : locale === 'it' ? 'it-IT' : 'fr-FR') : null,
  }
}

const ORDER: Record<TripPhase, number> = { during: 0, before: 1, plan: 2, after: 3 }

/** Voyages du compte connecté (adresse Google vérifiée) : en cours, prochain départ, en préparation, puis terminés. Trois au plus. */
export async function customerTrips(email: string, locale: Locale, now = new Date()): Promise<TripView[]> {
  const quotes = await prisma.quoteRequest.findMany({
    where: { email, OR: [{ status: 'CONFIRME' }, { archivedAt: null, status: { in: ['NOUVEAU', 'CONTACTE', 'DEVIS_ENVOYE'] } }] },
    orderBy: { createdAt: 'desc' },
    take: 30,
  })
  const sorted = quotes
    .map((q) => ({ q, m: tripMoment(q, now) }))
    .sort((a, b) => {
      if (a.m.phase !== b.m.phase) return ORDER[a.m.phase] - ORDER[b.m.phase]
      const x = a.m.start?.getTime() ?? Infinity
      const y = b.m.start?.getTime() ?? Infinity
      if (a.m.phase === 'before' && x !== y) return x - y
      return a.m.phase === 'after' ? y - x : 0
    })
    .slice(0, 3)
  // Voyages confirmés : témoignage déjà écrit, ou formulaire prêt à remplir
  const testimonials = await getTripTestimonials(sorted.map(({ q }) => q).filter((q) => canWriteTestimonial(q.status)))
  return Promise.all(sorted.map(async ({ q }) => ({ ...(await tripView(q, locale, now)), testimonial: testimonials.get(q.id) })))
}
