import { createHmac, timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendPushToAdmins } from '@/lib/push'
import { BOUNCE_PREFIX, COMPLAINT_PREFIX, EMAIL_CHECK_AUTHOR } from '@/lib/email-check'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * Webhook Resend : e-mail refusé (email.bounced) ou signalé comme spam (email.complained).
 * Signature Svix vérifiée avec RESEND_WEBHOOK_SECRET (« whsec_… », fichier .env du serveur).
 * Effet : note « E-mail refusé » dans le journal des demandes de ce client + notification aux admins.
 */

const TOLERANCE_S = 5 * 60

function verify(raw: string, headers: Headers, secret: string) {
  const id = headers.get('svix-id')
  const timestamp = headers.get('svix-timestamp')
  const signatures = headers.get('svix-signature')
  if (!id || !timestamp || !signatures) return false
  const ts = Number(timestamp)
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > TOLERANCE_S) return false
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64')
  const expected = createHmac('sha256', key).update(`${id}.${timestamp}.${raw}`).digest()
  return signatures.split(' ').some((part) => {
    const [version, sig] = part.split(',')
    if (version !== 'v1' || !sig) return false
    const given = Buffer.from(sig, 'base64')
    return given.length === expected.length && timingSafeEqual(given, expected)
  })
}

type ResendEvent = {
  type?: string
  data?: { to?: string[] | string; subject?: string; bounce?: { message?: string; type?: string; subType?: string } }
}

export async function POST(request: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET || ''
  if (!secret) return NextResponse.json({ error: 'Webhook non configuré' }, { status: 503 })
  const raw = await request.text()
  if (!verify(raw, request.headers, secret)) return NextResponse.json({ error: 'Signature invalide' }, { status: 401 })

  let event: ResendEvent
  try {
    event = JSON.parse(raw) as ResendEvent
  } catch {
    return NextResponse.json({ error: 'Contenu invalide' }, { status: 400 })
  }
  const bounced = event.type === 'email.bounced'
  const complained = event.type === 'email.complained'
  if (!bounced && !complained) return NextResponse.json({ ignored: event.type || null })

  const team = (process.env.CONTACT_EMAIL || 'contact@anabo.mg').toLowerCase()
  const recipients = (Array.isArray(event.data?.to) ? event.data!.to : [event.data?.to])
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.replace(/^.*<([^>]+)>.*$/, '$1').trim().toLowerCase())
    .filter((v) => v && v !== team)

  const subject = event.data?.subject ? ` (« ${event.data.subject.slice(0, 120)} »)` : ''
  const reason = bounced ? event.data?.bounce?.message?.slice(0, 300) : ''
  const now = new Date()
  let flagged = 0

  for (const address of recipients) {
    // Demandes de ce client (même adresse, quelle que soit la casse), les plus récentes
    const quotes = await prisma.quoteRequest.findMany({
      where: { email: address },
      select: { id: true, reference: true, firstName: true, lastName: true },
      orderBy: { createdAt: 'desc' },
      take: 10,
    })
    for (const q of quotes) {
      await prisma.quoteInteraction.create({
        data: {
          quoteId: q.id,
          occurredAt: now,
          channel: 'EMAIL',
          direction: 'SORTANT',
          author: EMAIL_CHECK_AUTHOR,
          summary: bounced
            ? `${BOUNCE_PREFIX} par la messagerie de ${address}${subject}${reason ? ` : ${reason}` : ''}. Contactez le client par WhatsApp ou téléphone, puis corrigez son adresse dans la fiche.`
            : `${COMPLAINT_PREFIX} par ${address}${subject}. Les e-mails automatiques sont arrêtés pour ce client ; contactez-le par WhatsApp ou téléphone.`,
        },
      })
      flagged++
    }
    if (quotes[0]) {
      await sendPushToAdmins({
        title: bounced ? 'E-mail refusé' : 'E-mail signalé comme spam',
        body: `${quotes[0].firstName} ${quotes[0].lastName} (${quotes[0].reference}) : ${address}. Contactez le client par WhatsApp ou téléphone.`,
        url: `/admin/demandes/${quotes[0].id}`,
        tag: `email-${quotes[0].id}`,
      }).catch(() => undefined)
    }
  }

  return NextResponse.json({ ok: true, flagged })
}
