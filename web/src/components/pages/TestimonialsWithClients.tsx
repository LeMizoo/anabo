import type { ComponentProps } from 'react'
import { getApprovedCustomerTestimonials } from '@/lib/customer-testimonials'
import { TestimonialsSection } from './TestimonialsSection'

type Props = ComponentProps<typeof TestimonialsSection>

/**
 * Bloc « Témoignages » : ceux choisis dans Sanity Studio, puis les témoignages des clients
 * écrits depuis « Mes voyages » et publiés par l'équipe dans l'Admin (les plus récents d'abord).
 */
export async function TestimonialsWithClients({ block, locale }: Props) {
  const clients = await getApprovedCustomerTestimonials({ limit: 12 })
  const studio = block.testimonials || []
  const seen = new Set(studio.map((t) => t.content.trim()))
  const testimonials = [...studio, ...clients.filter((c) => !seen.has(c.content.trim()))]
  return <TestimonialsSection block={{ ...block, testimonials }} locale={locale} />
}
