'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireStaff } from '@/lib/admin-access'
import { LANGUAGE_LABEL, TRANSLATION_CHECK_ID, TRANSLATION_CHECK_TYPE, sanityTranslationClient } from '@/lib/translation-status'
import { prepareAlignment } from '@/lib/auto-align'

/** Pages d'où l'on peut cliquer « Rien à reporter » (retour au même endroit). */
const RETURNS: Record<string, string> = { '/admin/traductions': '#tr-a-aligner' }

/**
 * « Rien à reporter » : la modification ne concernait qu'une langue (faute de frappe, photo…).
 * Mémorise la date de la dernière publication du groupe ; une nouvelle publication fera revenir l'alerte.
 */
export async function dismissTranslationAction(formData: FormData) {
  await requireStaff()
  const requested = String(formData.get('returnTo') || '')
  const page = RETURNS[requested] !== undefined ? requested : '/admin/traductions'
  const back = (kind: 'ok' | 'erreur', message: string) => redirect(`${page}?${kind}=${encodeURIComponent(message)}${RETURNS[page]}`)
  const group = String(formData.get('group') || '').slice(0, 200)
  const at = String(formData.get('at') || '').slice(0, 40)
  if (!/^(page|legal):.+/.test(group) || Number.isNaN(Date.parse(at))) back('erreur', 'Page introuvable.')
  if (!process.env.SANITY_API_WRITE_TOKEN) back('erreur', 'Clé d’écriture Sanity absente du serveur (SANITY_API_WRITE_TOKEN).')

  const client = sanityTranslationClient(true)
  try {
    const current = await client.fetch<{ group?: string; at?: string; _key?: string }[] | null>(`*[_id == $id][0].acks`, { id: TRANSLATION_CHECK_ID })
    const acks = (current || []).filter((a) => a.group && a.group !== group)
    acks.push({ _key: randomUUID().slice(0, 12), group, at })
    await client
      .transaction()
      .createIfNotExists({ _id: TRANSLATION_CHECK_ID, _type: TRANSLATION_CHECK_TYPE, acks: [] })
      .patch(TRANSLATION_CHECK_ID, (p) => p.set({ acks }))
      .commit()
  } catch (err) {
    console.error('dismissTranslationAction', err)
    back('erreur', 'Enregistrement impossible dans Sanity. Réessayez dans un instant.')
  }
  revalidatePath('/admin/traductions')
  back('ok', 'Noté : rien à reporter pour cette page.')
}

/** « Remettre à aligner » : annule un « Rien à reporter » ; la page revient dans « À aligner ». */
export async function restoreTranslationAction(formData: FormData) {
  await requireStaff()
  const back = (kind: 'ok' | 'erreur', message: string) => redirect(`/admin/traductions?${kind}=${encodeURIComponent(message)}#tr-a-aligner`)
  const group = String(formData.get('group') || '').slice(0, 200)
  if (!/^(page|legal):.+/.test(group)) back('erreur', 'Page introuvable.')
  if (!process.env.SANITY_API_WRITE_TOKEN) back('erreur', 'Clé d’écriture Sanity absente du serveur (SANITY_API_WRITE_TOKEN).')

  const client = sanityTranslationClient(true)
  try {
    const current = await client.fetch<{ group?: string; at?: string; _key?: string }[] | null>(`*[_id == $id][0].acks`, { id: TRANSLATION_CHECK_ID })
    const acks = (current || []).filter((a) => a.group && a.group !== group)
    await client.patch(TRANSLATION_CHECK_ID).set({ acks }).commit()
  } catch (err) {
    console.error('restoreTranslationAction', err)
    back('erreur', 'Enregistrement impossible dans Sanity. Réessayez dans un instant.')
  }
  revalidatePath('/admin/traductions')
  back('ok', 'La page est remise à aligner.')
}

/**
 * « Préparer l'alignement automatique » : reporte la dernière modification dans un brouillon de chaque autre langue
 * (src/lib/auto-align.ts). Rien n'est publié : relecture et Publish dans Studio.
 */
export async function prepareAlignmentAction(formData: FormData) {
  await requireStaff()
  const back = (kind: 'ok' | 'erreur', message: string) => redirect(`/admin/traductions?${kind}=${encodeURIComponent(message)}#tr-a-aligner`)
  const group = String(formData.get('group') || '').slice(0, 200)
  if (!/^(page|legal):.+/.test(group)) back('erreur', 'Page introuvable.')
  if (!process.env.SANITY_API_WRITE_TOKEN) back('erreur', 'Clé d’écriture Sanity absente du serveur (SANITY_API_WRITE_TOKEN).')
  let message = ''
  try {
    const run = await prepareAlignment(group)
    const parts = run.results.map((r) =>
      r.draftId
        ? `${LANGUAGE_LABEL[r.language] || r.language} : ${r.applied.length} reporté(s), ${r.translate.length} à traduire, ${r.manual.length} à faire à la main`
        : `${LANGUAGE_LABEL[r.language] || r.language} : rien à reporter automatiquement`,
    )
    message = `Brouillons préparés. ${parts.join(' · ')}. Relisez chaque brouillon dans Studio, puis Publish.`
  } catch (err) {
    console.error('prepareAlignmentAction', err)
    back('erreur', 'Alignement impossible pour le moment. Réessayez dans un instant.')
  }
  revalidatePath('/admin/traductions')
  back('ok', message)
}
