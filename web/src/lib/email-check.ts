import { promises as dnsPromises } from 'node:dns'
import { prisma } from '@/lib/prisma'
import { NOT_ARCHIVED } from '@/lib/quote-archive'
import { EMAIL_FORMAT, suggestEmail } from '@/lib/email-suggest'
import { formatMgDate } from '@/lib/datetime'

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

export type EmailDomainStatus = 'ok' | 'invalid' | 'unknown'

/**
 * Le domaine de l'adresse peut-il recevoir des e-mails ? Aucun message n'est envoyé : simple question DNS.
 * - ok : le domaine a un serveur de messagerie (MX) ou, à défaut, une adresse (A/AAAA) ;
 * - invalid : le domaine n'existe pas, n'a aucun serveur, ou déclare refuser tout e-mail (« null MX ») ;
 * - unknown : panne DNS ou délai dépassé (4 s).
 */
export async function emailDomainStatus(email: string): Promise<EmailDomainStatus> {
  const domain = email.trim().toLowerCase().split('@')[1]
  if (!domain || !domain.includes('.')) return 'invalid'
  const dns = resolver()
  const check = (async (): Promise<EmailDomainStatus> => {
    let unknown = false
    try {
      const mx = await dns.resolveMx(domain)
      if (mx.length) {
        // « null MX » (RFC 7505) : le domaine annonce qu'il ne reçoit aucun e-mail
        return mx.every((m) => !m.exchange || m.exchange === '.') ? 'invalid' : 'ok'
      }
    } catch (error) {
      if (!NOT_FOUND.has((error as { code?: string }).code || '')) unknown = true
    }
    // Sans MX, un domaine peut recevoir sur son adresse principale (A/AAAA)
    const a = await hasRecords(() => dns.resolve4(domain))
    if (a) return 'ok'
    const aaaa = await hasRecords(() => dns.resolve6(domain))
    if (aaaa) return 'ok'
    return unknown || a === null || aaaa === null ? 'unknown' : 'invalid'
  })()
  const timeout = new Promise<EmailDomainStatus>((resolve) => setTimeout(() => resolve('unknown'), 4000))
  return Promise.race([check, timeout])
}

/**
 * true si le domaine de l'adresse peut recevoir des e-mails ; false s'il n'existe pas ou n'a aucun serveur.
 * En cas de panne DNS ou de délai dépassé : true (on ne bloque jamais un client pour une panne).
 */
export async function emailDomainAccepts(email: string): Promise<boolean> {
  return (await emailDomainStatus(email)) !== 'invalid'
}

export type EmailCheck = {
  /** ok : rien à signaler ; typo : faute de frappe probable ; format : adresse mal écrite ;
   *  domain : domaine qui ne peut pas recevoir d'e-mails ; bounced : déjà refusée à l'envoi ; unknown : DNS indisponible ; none : pas d'adresse */
  verdict: 'ok' | 'typo' | 'format' | 'domain' | 'bounced' | 'unknown' | 'none'
  suggestion: string | null
  message: string
}

/** Vérification complète d'une adresse, sans rien envoyer. `bounce` : note de refus en cours, s'il y en a une. */
export async function checkEmailAddress(raw: string, bounce?: EmailIssue | null, cache?: Map<string, Promise<EmailDomainStatus>>): Promise<EmailCheck> {
  const email = (raw || '').trim().toLowerCase()
  if (!email) return { verdict: 'none', suggestion: null, message: 'Pas d’adresse e-mail : contact par WhatsApp ou téléphone.' }
  const suggestion = suggestEmail(email)
  const hint = suggestion ? ` Vouliez-vous dire ${suggestion} ?` : ''
  if (!EMAIL_FORMAT.test(email)) return { verdict: 'format', suggestion, message: `Adresse mal écrite.${hint}` }
  if (bounce) return { verdict: 'bounced', suggestion, message: `Déjà refusée par la messagerie du client (le ${formatMgDate(bounce.at)}).${hint}` }
  const domain = email.split('@')[1]
  let pending = cache?.get(domain)
  if (!pending) {
    pending = emailDomainStatus(email)
    cache?.set(domain, pending)
  }
  const status = await pending
  if (status === 'invalid') return { verdict: 'domain', suggestion, message: `Le domaine ${domain} ne peut pas recevoir d’e-mails.${hint}` }
  if (suggestion) return { verdict: 'typo', suggestion, message: `Faute de frappe probable : vouliez-vous dire ${suggestion} ?` }
  if (status === 'unknown') return { verdict: 'unknown', suggestion: null, message: 'Vérification impossible pour le moment (DNS indisponible) : réessayez plus tard.' }
  return { verdict: 'ok', suggestion: null, message: `Le domaine ${domain} reçoit bien des e-mails. Seul un envoi confirme que la boîte existe : un refus apparaîtra en « E-mail invalide ».` }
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
