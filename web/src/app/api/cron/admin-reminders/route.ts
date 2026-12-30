import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { getAdminAlerts } from '@/lib/admin-alerts'
import { sendPushToAdmins } from '@/lib/push'
import { sendTranslationTodosEmail } from '@/lib/email'
import { getTranslationTodos, sanityTranslationClient, TRANSLATION_CHECK_ID, TRANSLATION_CHECK_TYPE } from '@/lib/translation-status'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * E-mail « Pages à aligner » à contact@anabo.mg : une fois par jour (heure de Madagascar)
 * tant qu'il en reste. Le jour du dernier envoi est noté dans le document interne translationChecks
 * (champ emailedOn) pour ne pas l'envoyer deux fois si le cron est relancé. Le premier e-mail contient
 * aussi le guide « Lire contact@anabo.mg dans Gmail » (champ gmailHelpSentOn).
 */
async function emailTranslationTodos(): Promise<number | string> {
  const todos = await getTranslationTodos()
  if (!todos.length) return 0
  const today = new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 10)
  const client = sanityTranslationClient(true)
  const state = await client.fetch<{ emailedOn?: string; gmailHelpSentOn?: string } | null>('*[_id == $id][0]{emailedOn, gmailHelpSentOn}', { id: TRANSLATION_CHECK_ID })
  if (state?.emailedOn === today) return 'déjà envoyé aujourd’hui'
  // Premier e-mail : guide pour lire contact@anabo.mg dans Gmail (une seule fois)
  const gmailHelp = !state?.gmailHelpSentOn
  await sendTranslationTodosEmail(todos, { gmailHelp })
  await client.transaction()
    .createIfNotExists({ _id: TRANSLATION_CHECK_ID, _type: TRANSLATION_CHECK_TYPE, acks: [] })
    .patch(TRANSLATION_CHECK_ID, (p) => p.set(gmailHelp ? { emailedOn: today, gmailHelpSentOn: today } : { emailedOn: today }))
    .commit()
  return todos.length
}

function validKey(given: string | null) {
  const expected = process.env.CRON_SECRET || ''
  if (!expected || !given) return false
  const a = Buffer.from(given)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

/**
 * Rappel des actions à faire, envoyé en notification push aux admins.
 * Appelé par une tâche planifiée cPanel (Cron Jobs), par exemple :
 *   curl -s "https://roadtrip.anabo.mg/api/cron/admin-reminders?key=CRON_SECRET"
 */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const key = url.searchParams.get('key') || request.headers.get('x-cron-key')
  if (!validKey(key)) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const translationEmail = await emailTranslationTodos().catch((err) => `erreur : ${err instanceof Error ? err.message : err}`)
  const alerts = await getAdminAlerts()
  if (alerts.total === 0) return NextResponse.json({ sent: 0, alerts, translationEmail })

  const parts = [
    alerts.newRequests && `${alerts.newRequests} nouvelle(s) demande(s)`,
    alerts.quotesToSend && `${alerts.quotesToSend} devis à envoyer`,
    alerts.quotesToFollowUp && `${alerts.quotesToFollowUp} devis à relancer`,
    alerts.capacityIssues && `${alerts.capacityIssues} chevauchement(s) de voyages : ajoutez des véhicules/chauffeurs en renfort`,
    alerts.depositsPending && `${alerts.depositsPending} acompte(s) en attente`,
    alerts.documentsToReview && `${alerts.documentsToReview} demande(s) avec des documents reçus à consulter`,
    alerts.tripsToArchive && `${alerts.tripsToArchive} voyage(s) terminé(s) à archiver`,
    alerts.testimonialsToReview && `${alerts.testimonialsToReview} témoignage(s) de client à valider`,
    alerts.translationsToDo && `${alerts.translationsToDo} page(s) Sanity à aligner dans les autres langues`,
  ].filter(Boolean)

  const result = await sendPushToAdmins({
    title: `ANABO : ${alerts.total} action(s) à faire`,
    body: parts.join(' · '),
    url: alerts.capacityIssues ? '/admin/planning' : alerts.quotesToSend ? '/admin/demandes?status=CONTACTE' : alerts.newRequests ? '/admin/demandes?status=NOUVEAU' : alerts.quotesToFollowUp ? '/admin/demandes?suivi=relance' : alerts.depositsPending || alerts.documentsToReview || alerts.tripsToArchive || alerts.emailsBounced ? '/admin/a-valider' : alerts.testimonialsToReview ? '/admin/temoignages' : '/admin/traductions',
    tag: 'daily-reminder',
  })

  return NextResponse.json({ ...result, alerts, translationEmail })
}
