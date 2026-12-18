import { prisma } from '@/lib/prisma'
import type { AdminLang } from '@/lib/admin-lang-shared'

export type EmailHistoryItem = {
  id: string
  toEmail: string
  reference: string | null
  kind: string
  subject: string
  html: string
  attachments: string | null
  status: string
  error: string | null
  sentAt: Date
}

/**
 * E-mails envoyés à un client (copies de la table EmailMessage, script 0029), du plus récent au plus ancien.
 * Recherche par adresse(s) et par référence(s) de demande. null = table absente.
 */
export async function loadEmailHistory({ emails = [], references = [], take = 100 }: { emails?: string[]; references?: string[]; take?: number }): Promise<EmailHistoryItem[] | null> {
  const addresses = [...new Set(emails.map((e) => e.trim().toLowerCase()).filter(Boolean))]
  const refs = [...new Set(references.filter(Boolean))]
  if (!addresses.length && !refs.length) return []
  try {
    return await prisma.emailMessage.findMany({
      where: { OR: [...(addresses.length ? [{ toEmail: { in: addresses } }] : []), ...(refs.length ? [{ reference: { in: refs } }] : [])] },
      orderBy: { sentAt: 'desc' },
      take,
    })
  } catch {
    return null
  }
}

const STATUS_NAMES: Record<string, [string, string]> = {
  NOUVEAU: ['nouvelle demande', 'new request'],
  CONTACTE: ['client contacté', 'client contacted'],
  DEVIS_ENVOYE: ['devis', 'quote'],
  CONFIRME: ['confirmation', 'confirmation'],
  PERDU: ['demande close', 'request closed'],
}

const KIND_LABELS: Record<string, [string, string]> = {
  DEMANDE_RECUE: ['Accusé de réception de la demande', 'Request acknowledgement'],
  ACOMPTE: ['Acompte reçu', 'Deposit received'],
  PAIEMENT: ['Paiement reçu (reçu joint)', 'Payment received (receipt attached)'],
  MODIFICATION: ['Modification du voyage', 'Trip change'],
  RELANCE: ['Relance automatique', 'Automatic follow-up'],
  REMERCIEMENT: ['Remerciement après le voyage', 'Thank-you after the trip'],
}

/** Libellé du type d'e-mail, dans la langue de l'Admin. */
export function emailKindLabel(kind: string, lang: AdminLang) {
  const i = lang === 'en' ? 1 : 0
  if (KIND_LABELS[kind]) return KIND_LABELS[kind][i]
  if (kind.startsWith('STATUT_')) {
    const s = STATUS_NAMES[kind.slice(7)]
    return s ? `${lang === 'en' ? 'Status: ' : 'Statut : '}${s[i]}` : kind
  }
  return kind
}

/** Page HTML affichée dans le cadre de lecture : liens ouverts dans un nouvel onglet. */
export function emailPreviewDocument(html: string) {
  const base = '<base target="_blank">'
  return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => `${m}${base}`) : `<!doctype html><html><head><meta charset="utf-8">${base}</head><body style="font-family: system-ui, sans-serif; margin: 12px;">${html}</body></html>`
}
