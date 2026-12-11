import { promises as dnsPromises } from 'node:dns'
import { prisma } from '@/lib/prisma'
import { NOT_ARCHIVED } from '@/lib/quote-archive'

/**
 * Validité des adresses e-mail des clients.
 * 1. À la saisie : le domaine doit pouvoir recevoir des e-mails (enregistrement DNS MX, sinon A/AAAA).
 * 2. Après l'envoi : Resend signale les e-mails refusés (bounce) ou signalés comme spam (webhook
 *    /api/webhooks/resend) ; une note « E-mail refusé » est ajoutée au journal de la demande.
 *    La demande est marquée « E-mail invalide » jusqu'à la correction de l'adresse dans sa fiche,
 *    et les e-mails automatiques (relance, remerciement) ne partent plus.
 */

export const EMAIL_CHECK_AUTHOR = 'Contrôle e-mail'
export const BOUNCE_PREFIX = 'E-mail refusé'
export const COMPLAINT_PREFIX = 'E-mail signalé comme spam'
export const CORRECTED_PREFIX = 'Adresse e-mail corrigée'

const NOT_FOUND = new Set(['ENOTFOUND', 'ENODATA', 'NXDOMAIN'])

// Serveurs DNS facultatifs (EMAIL_DNS_SERVERS=1.1.1.1,8.8.8.8) ; sinon ceux du système.
function resolver() {
  const servers = (process.env.EMAIL_DNS_SERVERS || '').split(',').map((s) => s.trim()).filter(Boolean)
  if (!servers.length) return dnsPromises
  const r = new dnsPromises.Resolver({ timeout: 2000, tries: 1 })
  r.setServers(servers)
  return r
}

async function hasRecords(lookup: () => Promise<unknown[]>): Promise<boolean | null> {
  try {
    return (await lookup()).length > 0
  } catch (error) {
    const code = (error as { code?: string }).code || ''
    return NOT_FOUND.has(code) ? false : null
  }
}

/**
 * true si le domaine de l'adresse peut recevoir des e-mails ; false s'il n'existe pas ou n'a aucun serveur.
 * En cas de panne DNS ou de délai dépassé : true (on ne bloque jamais un client pour une panne).
 */
export async function emailDomainAccepts(email: string): Promise<boolean> {
  const domain = email.trim().toLowerCase().split('@')[1]
  if (!domain) return false
  const dns = resolver()
  const check = (async () => {
    const mx = await hasRecords(() => dns.resolveMx(domain))
    if (mx !== false) return true
    // Sans MX, un domaine peut recevoir sur son adresse principale (A/AAAA)
    const a = await hasRecords(() => dns.resolve4(domain))
    if (a !== false) return true
    const aaaa = await hasRecords(() => dns.resolve6(domain))
    return aaaa !== false
  })()
  const timeout = new Promise<boolean>((resolve) => setTimeout(() => resolve(true), 4000))
  return Promise.race([check, timeout])
}

export type EmailIssue = { at: Date; summary: string }

/**
 * Demandes dont l'adresse a été refusée (ou signalée comme spam) et pas encore corrigée.
 * Clé : id de la demande ; valeur : dernière note de refus.
 */
export async function emailIssues(quoteIds: string[]): Promise<Map<string, EmailIssue>> {
  const result = new Map<string, EmailIssue>()
  if (!quoteIds.length) return result
  const notes = await prisma.quoteInteraction
    .findMany({ where: { quoteId: { in: quoteIds }, author: EMAIL_CHECK_AUTHOR }, orderBy: { occurredAt: 'asc' }, select: { quoteId: true, occurredAt: true, summary: true } })
    .catch(() => [])
  for (const n of notes) {
    if (n.summary.startsWith(CORRECTED_PREFIX)) result.delete(n.quoteId)
    else result.set(n.quoteId, { at: n.occurredAt, summary: n.summary })
  }
  return result
}

/** Demandes en cours (non archivées) avec une adresse e-mail refusée, pas encore corrigée. */
export async function openEmailIssues() {
  const flagged = await prisma.quoteInteraction
    .findMany({ where: { author: EMAIL_CHECK_AUTHOR, OR: [{ summary: { startsWith: BOUNCE_PREFIX } }, { summary: { startsWith: COMPLAINT_PREFIX } }] }, select: { quoteId: true }, distinct: ['quoteId'] })
    .catch(() => [] as { quoteId: string }[])
  if (!flagged.length) return []
  const quotes = await prisma.quoteRequest.findMany({
    where: { ...NOT_ARCHIVED, id: { in: flagged.map((f) => f.quoteId) } },
    select: { id: true, reference: true, firstName: true, lastName: true, email: true, phone: true, status: true },
    orderBy: { createdAt: 'desc' },
  })
  const issues = await emailIssues(quotes.map((q) => q.id))
  return quotes.filter((q) => issues.has(q.id)).map((q) => ({ ...q, issue: issues.get(q.id)! }))
}
