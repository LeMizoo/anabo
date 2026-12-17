'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getCurrentCustomerAccount } from '@/lib/customer-account'
import { canWriteTestimonial } from '@/lib/customer-testimonials'
import { TESTIMONIAL_LIMITS } from '@/lib/testimonial-limits'
import { rateLimitHit } from '@/lib/rate-limit'

export type TestimonialFormState = { ok: boolean; error: string | null }

type Lang = 'fr' | 'en' | 'it'

const ERRORS: Record<Lang, Record<string, string>> = {
  fr: {
    session: 'Votre session a expiré : reconnectez-vous avec Google puis réessayez.',
    trip: 'Ce voyage n’est pas encore confirmé : le témoignage sera possible une fois le voyage confirmé.',
    published: 'Votre témoignage est déjà publié. Pour le modifier, écrivez-moi par e-mail.',
    name: `Indiquez le nom à afficher (${TESTIMONIAL_LIMITS.nameMin} à ${TESTIMONIAL_LIMITS.nameMax} caractères).`,
    country: `Le pays ne peut pas dépasser ${TESTIMONIAL_LIMITS.countryMax} caractères.`,
    rating: 'Choisissez une note de 1 à 5 étoiles.',
    content: `Votre témoignage doit faire entre ${TESTIMONIAL_LIMITS.contentMin} et ${TESTIMONIAL_LIMITS.contentMax} caractères.`,
    consent: 'Cochez la case pour accepter la publication de votre témoignage sur le site.',
    tooMany: 'Trop d’envois en peu de temps : réessayez dans quelques minutes.',
    failed: 'L’enregistrement n’a pas abouti. Réessayez dans quelques instants.',
  },
  en: {
    session: 'Your session has expired: sign in again with Google and try again.',
    trip: 'This trip is not confirmed yet: you will be able to leave a testimonial once it is confirmed.',
    published: 'Your testimonial is already published. To change it, please e-mail me.',
    name: `Enter the name to display (${TESTIMONIAL_LIMITS.nameMin} to ${TESTIMONIAL_LIMITS.nameMax} characters).`,
    country: `The country cannot exceed ${TESTIMONIAL_LIMITS.countryMax} characters.`,
    rating: 'Choose a rating from 1 to 5 stars.',
    content: `Your testimonial must be between ${TESTIMONIAL_LIMITS.contentMin} and ${TESTIMONIAL_LIMITS.contentMax} characters long.`,
    consent: 'Tick the box to agree to your testimonial being published on the website.',
    tooMany: 'Too many attempts in a short time: please try again in a few minutes.',
    failed: 'Saving failed. Please try again in a moment.',
  },
  it: {
    session: 'La vostra sessione è scaduta: accedete di nuovo con Google e riprovate.',
    trip: 'Questo viaggio non è ancora confermato: potrete lasciare una testimonianza una volta confermato.',
    published: 'La vostra testimonianza è già pubblicata. Per modificarla, scrivetemi via e-mail.',
    name: `Indicate il nome da mostrare (da ${TESTIMONIAL_LIMITS.nameMin} a ${TESTIMONIAL_LIMITS.nameMax} caratteri).`,
    country: `Il paese non può superare ${TESTIMONIAL_LIMITS.countryMax} caratteri.`,
    rating: 'Scegliete un voto da 1 a 5 stelle.',
    content: `La vostra testimonianza deve contenere da ${TESTIMONIAL_LIMITS.contentMin} a ${TESTIMONIAL_LIMITS.contentMax} caratteri.`,
    consent: 'Spuntate la casella per accettare la pubblicazione della vostra testimonianza sul sito.',
    tooMany: 'Troppi invii in poco tempo: riprova tra qualche minuto.',
    failed: 'Il salvataggio non è riuscito. Riprovate tra qualche istante.',
  },
}

const clean = (value: FormDataEntryValue | null) => String(value ?? '').replace(/\s+\n/g, '\n').trim()

/**
 * Témoignage d'un client connecté (Google) pour l'un de ses voyages confirmés.
 * Enregistré « à valider » : il n'apparaît sur le site qu'après validation par l'équipe.
 * Modifiable tant qu'il n'est pas publié.
 */
export async function submitCustomerTestimonial(_prev: TestimonialFormState, formData: FormData): Promise<TestimonialFormState> {
  const lang: Lang = (['fr', 'en', 'it'] as const).find((l) => l === formData.get('locale')) ?? 'fr'
  const t = ERRORS[lang]
  const account = await getCurrentCustomerAccount()
  if (!account) return { ok: false, error: t.session }

  const reference = clean(formData.get('reference')).slice(0, 32)
  const authorName = clean(formData.get('authorName')).replace(/\s+/g, ' ')
  const authorCountry = clean(formData.get('authorCountry')).replace(/\s+/g, ' ')
  const content = clean(formData.get('content'))
  const rating = Number(formData.get('rating'))

  if (authorName.length < TESTIMONIAL_LIMITS.nameMin || authorName.length > TESTIMONIAL_LIMITS.nameMax) return { ok: false, error: t.name }
  if (authorCountry.length > TESTIMONIAL_LIMITS.countryMax) return { ok: false, error: t.country }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, error: t.rating }
  if (content.length < TESTIMONIAL_LIMITS.contentMin || content.length > TESTIMONIAL_LIMITS.contentMax) return { ok: false, error: t.content }
  if (formData.get('consent') !== 'on') return { ok: false, error: t.consent }

  if ((await rateLimitHit(`testimonial:${account.googleSubject}`, 10 * 60_000)) > 10) return { ok: false, error: t.tooMany }

  // La demande doit appartenir à ce compte (même adresse e-mail) et être confirmée.
  const quote = await prisma.quoteRequest.findUnique({
    where: { reference },
    select: { id: true, email: true, status: true, locale: true, circuitSlug: true, circuitTitle: true },
  })
  if (!quote || quote.email.trim().toLowerCase() !== account.email) return { ok: false, error: t.session }
  if (!canWriteTestimonial(quote.status)) return { ok: false, error: t.trip }

  try {
    const existing = await prisma.customerTestimonial.findUnique({ where: { quoteId: quote.id }, select: { status: true } })
    if (existing?.status === 'APPROVED') return { ok: false, error: t.published }
    const data = {
      email: account.email,
      authorName,
      authorCountry: authorCountry || null,
      rating,
      content,
      locale: lang,
      circuitSlug: quote.circuitSlug,
      circuitTitle: quote.circuitTitle,
      // Nouvel envoi ou modification : de nouveau « à valider »
      status: 'PENDING',
      reviewedAt: null,
      reviewedBy: null,
    }
    await prisma.customerTestimonial.upsert({
      where: { quoteId: quote.id },
      create: { quoteId: quote.id, ...data },
      update: data,
    })
  } catch {
    return { ok: false, error: t.failed }
  }
  revalidatePath(`/${lang}/compte`)
  return { ok: true, error: null }
}
