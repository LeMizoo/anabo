'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { signQuoteToken } from '@/lib/quote-token'

export type QuoteLookupState = { error: 'invalid' | 'notFound' | 'tooMany' | null }

const REFERENCE_PATTERN = /^AR-[A-Z0-9]+-[A-F0-9]+$/
const MAX_ATTEMPTS = 10
const WINDOW_MS = 15 * 60 * 1000
const attempts = new Map<string, { count: number; first: number }>()

function tooManyAttempts(key: string) {
  const now = Date.now()
  const entry = attempts.get(key)
  if (!entry || now - entry.first > WINDOW_MS) {
    attempts.set(key, { count: 1, first: now })
    return false
  }
  entry.count += 1
  return entry.count > MAX_ATTEMPTS
}

/**
 * Suivi d'une demande sans compte : référence + e-mail de la demande.
 * Si les deux correspondent, redirection vers la page de suivi avec le lien signé (comme dans l'e-mail).
 * Réponse identique que la référence existe ou non ; essais limités par adresse IP.
 */
export async function lookupQuoteAction(_prev: QuoteLookupState, formData: FormData): Promise<QuoteLookupState> {
  const locale = ['fr', 'en', 'it'].includes(String(formData.get('locale'))) ? String(formData.get('locale')) : 'fr'
  const reference = String(formData.get('reference') || '').trim().toUpperCase().replace(/\s+/g, '').slice(0, 64)
  const email = String(formData.get('email') || '').trim().toLowerCase().slice(0, 191)

  if (!REFERENCE_PATTERN.test(reference) || !email.includes('@')) return { error: 'invalid' }

  const headerList = await headers()
  const ip = (headerList.get('x-forwarded-for') || headerList.get('x-real-ip') || 'local').split(',')[0].trim()
  if (tooManyAttempts(ip)) return { error: 'tooMany' }

  const quote = await prisma.quoteRequest.findUnique({ where: { reference }, select: { id: true, email: true } })
  if (!quote || quote.email.trim().toLowerCase() !== email) return { error: 'notFound' }

  redirect(`/${locale}/devis/${encodeURIComponent(reference)}?token=${encodeURIComponent(signQuoteToken(quote.id))}`)
}
