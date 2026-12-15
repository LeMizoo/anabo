import { sanityClient } from '@/lib/sanity'
import { getApprovedCustomerTestimonials } from '@/lib/customer-testimonials'

/** Nombre minimal d'avis notés pour afficher une note moyenne (en dessous, la moyenne ne rassure pas). */
export const REVIEW_STATS_MIN = 3

export type ReviewStats = { count: number; average: number }

/**
 * Note moyenne des avis publiés : témoignages Sanity notés et témoignages des clients publiés dans l'Admin.
 * Pour un circuit : seulement les avis liés à ce circuit. null s'il y a moins de REVIEW_STATS_MIN avis notés.
 */
export async function getReviewStats(options: { circuitSlug?: string } = {}): Promise<ReviewStats | null> {
  const [studio, clients] = await Promise.all([
    sanityClient
      .fetch<number[]>(
        options.circuitSlug
          ? `*[_type == "testimonial" && !(_id in path("drafts.**")) && published != false && defined(rating) && $slug in circuits].rating`
          : `*[_type == "testimonial" && !(_id in path("drafts.**")) && published != false && defined(rating)].rating`,
        options.circuitSlug ? { slug: options.circuitSlug } : {},
        { next: { revalidate: 300 } },
      )
      .catch(() => [] as number[]),
    getApprovedCustomerTestimonials({ circuitSlug: options.circuitSlug, limit: 500 }),
  ])
  const ratings = [...studio, ...clients.map((c) => c.rating)].filter((r) => typeof r === 'number' && r >= 1 && r <= 5)
  if (ratings.length < REVIEW_STATS_MIN) return null
  const average = Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
  return { count: ratings.length, average }
}
