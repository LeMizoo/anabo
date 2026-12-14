'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { signQuoteToken } from '@/lib/quote-token'
import { rateLimitHit, trustedClientIp } from '@/lib/rate-limit'

export type QuoteLookupState = { error: 'invalid' | 'notFound' | 'tooMany' | null }

const REFERENCE_PATTERN = /^AR-[A-Z0-9]+-[A-F0-9]+$/
const MAX_ATTEMPTS = 10
const MAX_PER_REFERENCE = 10
const WINDOW_MS = 15 * 60 * 1000

/**
 * Suivi d'une demande sans compte : référence + e-mail de la demande.
 * Si les deux correspondent, redirection vers la page de suivi avec le lien signé (comme dans l'e-mail).
 * Réponse identique que la référence existe ou non ; essais limités par adresse IP et par référence.
 */
export async function lookupQuoteAction(_prev: QuoteLookupState, formData: FormData): Promise<QuoteLookupState> {
  const locale = ['fr', 'en', 'it'].includes(String(formData.get('locale'))) ? String(formData.get('locale')) : 'fr'
  const reference = String(formData.get('reference') || '').trim().toUpperCase().replace(/\s+/g, '').slice(0, 64)
  const email = String(formData.get('email') || '').trim().toLowerCase().slice(0, 191)

  if (!REFERENCE_PATTERN.test(reference) || !email.includes('@')) return { error: 'invalid' }

  // Essais limités par adresse IP et par référence (compteurs partagés, table RateLimit)
  const ip = trustedClientIp(await headers()) || 'inconnue'
  const [byIp, byReference] = await Promise.all([rateLimitHit(`lookup-ip:${ip}`, WINDOW_MS), rateLimitHit(`lookup-ref:${reference}`, WINDOW_MS)])
  if (byIp > MAX_ATTEMPTS || byReference > MAX_PER_REFERENCE) return { error: 'tooMany' }

  const quote = await prisma.quoteRequest.findUnique({ where: { reference }, select: { id: true, email: true } })
  if (!quote || quote.email.trim().toLowerCase() !== email) return { error: 'notFound' }

  redirect(`/${locale}/devis/${encodeURIComponent(reference)}?token=${encodeURIComponent(signQuoteToken(quote.id))}`)
}
