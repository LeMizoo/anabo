import { prisma } from '@/lib/prisma'
import type { TripTestimonial } from '@/lib/trip-companion-shared'

/** Statuts d'un témoignage client : à valider, publié sur le site, non publié. */
export type TestimonialStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export { TESTIMONIAL_LIMITS } from '@/lib/testimonial-limits'
import { TESTIMONIAL_LIMITS } from '@/lib/testimonial-limits'

/** Nom affiché proposé par défaut : prénom et initiale du nom (« Anne M. »). */
export function defaultAuthorName(firstName: string, lastName: string) {
  const first = firstName.trim()
  const initial = lastName.trim().charAt(0).toUpperCase()
  return [first, initial ? `${initial}.` : ''].filter(Boolean).join(' ').slice(0, TESTIMONIAL_LIMITS.nameMax)
}

/** Un client peut écrire un témoignage pour un voyage confirmé (à venir, en cours ou terminé). */
export function canWriteTestimonial(status: string) {
  return status === 'CONFIRME'
}

/**
 * Témoignage de chaque voyage (déjà écrit, sinon formulaire prêt à remplir avec le nom et le pays du client),
 * pour My Way et « Mes voyages ». Avant la migration 0027 (table absente) : formulaires vides.
 */
export async function getTripTestimonials(trips: { id: string; firstName: string; lastName: string; country: string | null }[]): Promise<Map<string, TripTestimonial>> {
  const written = trips.length
    ? await prisma.customerTestimonial
        .findMany({ where: { quoteId: { in: trips.map((q) => q.id) } }, select: { quoteId: true, status: true, authorName: true, authorCountry: true, rating: true, content: true } })
        .catch(() => [])
    : []
  const byTrip = new Map(written.map((item) => [item.quoteId, item]))
  return new Map(
    trips.map((q) => {
      const item = byTrip.get(q.id)
      return [q.id, {
        status: (item?.status as TestimonialStatus | undefined) ?? null,
        defaults: {
          authorName: item?.authorName ?? defaultAuthorName(q.firstName, q.lastName),
          authorCountry: item?.authorCountry ?? q.country ?? '',
          rating: item?.rating ?? 5,
          content: item?.content ?? '',
        },
      }]
    }),
  )
}

export type PublicCustomerTestimonial = {
  _id: string
  authorName: string
  authorCountry?: string
  content: string
  rating: number
  date: string
  circuitSlug?: string | null
}

/**
 * Témoignages clients validés par l'équipe, les plus récents d'abord.
 * Avant la migration 0027 (table absente), renvoie une liste vide : le site fonctionne comme avant.
 */
export async function getApprovedCustomerTestimonials(options: { circuitSlug?: string; limit?: number } = {}): Promise<PublicCustomerTestimonial[]> {
  try {
    const rows = await prisma.customerTestimonial.findMany({
      where: { status: 'APPROVED', ...(options.circuitSlug ? { circuitSlug: options.circuitSlug } : {}) },
      orderBy: [{ reviewedAt: 'desc' }, { createdAt: 'desc' }],
      take: options.limit ?? 12,
      select: { id: true, authorName: true, authorCountry: true, content: true, rating: true, createdAt: true, circuitSlug: true },
    })
    return rows.map((row) => ({
      _id: `client-${row.id}`,
      authorName: row.authorName,
      authorCountry: row.authorCountry || undefined,
      content: row.content,
      rating: Math.min(5, Math.max(1, row.rating)),
      date: row.createdAt.toISOString().slice(0, 10),
      circuitSlug: row.circuitSlug,
    }))
  } catch {
    return []
  }
}

/** Nombre de témoignages à valider (cloche et menu de l'Admin) ; 0 avant la migration 0027. */
export async function countPendingTestimonials() {
  try {
    return await prisma.customerTestimonial.count({ where: { status: 'PENDING' } })
  } catch {
    return 0
  }
}
