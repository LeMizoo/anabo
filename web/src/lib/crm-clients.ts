import { prisma } from '@/lib/prisma'
import type { Prisma } from '@/generated/prisma/client'
import { clientKey, phoneKey } from '@/lib/crm'
import { effectiveContactSource, type ContactSource } from '@/lib/commercial'

const SELECT = {
  id: true, reference: true, status: true, firstName: true, lastName: true, email: true, phone: true, country: true,
  circuitTitle: true, startDate: true, endDate: true, quoteTotalAmount: true, quoteCurrency: true, contactSource: true,
  createdAt: true, updatedAt: true, archivedAt: true, serviceType: true, circuitSlug: true, vehicleCode: true,
  acceptedStartDate: true, acceptedEndDate: true, selectedDurationDays: true,
} as const

export type ClientQuote = Awaited<ReturnType<typeof loadQuotes>>[number]

function loadQuotes(where: Prisma.QuoteRequestWhereInput = {}) {
  return prisma.quoteRequest.findMany({ where, orderBy: { createdAt: 'desc' }, select: SELECT })
}

export type ClientSummary = {
  key: string
  name: string
  email: string
  phone: string
  country: string | null
  quotes: number
  confirmed: number
  /** Total des devis confirmés, par devise */
  revenue: Record<string, number>
  lastActivity: Date
  sources: ContactSource[]
}

/** Clients regroupés par e-mail (sinon téléphone), du plus récemment actif au plus ancien. */
export async function listClients(search = ''): Promise<ClientSummary[]> {
  const quotes = await loadQuotes()
  const byKey = new Map<string, ClientSummary>()
  for (const q of quotes) {
    const key = clientKey(q)
    if (!key) continue
    let c = byKey.get(key)
    if (!c) {
      // Les demandes sont triées de la plus récente à la plus ancienne : la première donne les coordonnées à jour
      c = { key, name: `${q.firstName} ${q.lastName}`.trim(), email: q.email, phone: q.phone, country: q.country, quotes: 0, confirmed: 0, revenue: {}, lastActivity: q.updatedAt, sources: [] }
      byKey.set(key, c)
    }
    c.quotes += 1
    if (!c.phone && q.phone) c.phone = q.phone
    if (!c.country && q.country) c.country = q.country
    if (q.updatedAt > c.lastActivity) c.lastActivity = q.updatedAt
    const source = effectiveContactSource(q)
    if (!c.sources.includes(source)) c.sources.push(source)
    if (q.status === 'CONFIRME') {
      c.confirmed += 1
      if (typeof q.quoteTotalAmount === 'number') {
        const cur = (q.quoteCurrency || 'EUR').toUpperCase()
        c.revenue[cur] = (c.revenue[cur] || 0) + q.quoteTotalAmount
      }
    }
  }
  const needle = search.trim().toLowerCase()
  const needleDigits = phoneKey(needle)
  return [...byKey.values()]
    .filter((c) => !needle || c.name.toLowerCase().includes(needle) || c.email.includes(needle) || (needleDigits.length >= 4 && phoneKey(c.phone).includes(needleDigits)))
    .sort((a, b) => b.lastActivity.getTime() - a.lastActivity.getTime())
}

/** Demandes d'un client à partir de sa clé (« e:adresse » ou « t:chiffres »). */
export async function quotesForClient(key: string) {
  if (key.startsWith('e:')) {
    const email = key.slice(2)
    return email ? loadQuotes({ email }) : []
  }
  if (key.startsWith('t:')) {
    const digits = key.slice(2)
    if (digits.length < 6) return []
    // Dossiers sans e-mail (peu nombreux), comparés sur le numéro normalisé (espaces et indicatif ignorés)
    const rows = await loadQuotes({ email: '' })
    return rows.filter((q) => phoneKey(q.phone) === digits)
  }
  return []
}
