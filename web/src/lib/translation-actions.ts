'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { requireStaff } from '@/lib/admin-access'
import { flash } from '@/lib/flash'
import { TRANSLATION_CHECK_ID, TRANSLATION_CHECK_TYPE, sanityTranslationClient } from '@/lib/translation-status'
import { prepareAlignment } from '@/lib/auto-align'

/**
 * Réponse à un clic : page mise à jour sur place et message en bas de l'écran, sans redirection.
 * (Un redirect() vers la même page avec un message dans l'adresse laisse parfois la page vide, constaté le 30/12/2026.)
 */
async function answer(message: string, tone: 'ok' | 'warning' = 'ok') {
  await flash(message, tone)
  revalidatePath('/admin/traductions')
}

/**
 * « Rien à reporter » : la modification ne concernait qu'une langue (faute de frappe, photo…).
 * Mémorise la date de la dernière publication du groupe ; une nouvelle publication fera revenir l'alerte.
 */
export async function dismissTranslationAction(formData: FormData) {
  await requireStaff()
  const group = String(formData.get('group') || '').slice(0, 200)
  const at = String(formData.get('at') || '').slice(0, 40)
  if (!/^(page|legal):.+/.test(group) || Number.isNaN(Date.parse(at))) return answer('Page introuvable.', 'warning')
  if (!process.env.SANITY_API_WRITE_TOKEN) return answer('Clé d’écriture Sanity absente du serveur (SANITY_API_WRITE_TOKEN).', 'warning')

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
    return answer('Enregistrement impossible dans Sanity. Réessayez dans un instant.', 'warning')
  }
  await answer('Noté : rien à reporter pour cette page.')
}

/** « Remettre à aligner » : annule un « Rien à reporter » ; la page revient dans « À aligner ». */
export async function restoreTranslationAction(formData: FormData) {
  await requireStaff()
  const group = String(formData.get('group') || '').slice(0, 200)
  if (!/^(page|legal):.+/.test(group)) return answer('Page introuvable.', 'warning')
  if (!process.env.SANITY_API_WRITE_TOKEN) return answer('Clé d’écriture Sanity absente du serveur (SANITY_API_WRITE_TOKEN).', 'warning')

  const client = sanityTranslationClient(true)
  try {
    const current = await client.fetch<{ group?: string; at?: string; _key?: string }[] | null>(`*[_id == $id][0].acks`, { id: TRANSLATION_CHECK_ID })
    const acks = (current || []).filter((a) => a.group && a.group !== group)
    await client.patch(TRANSLATION_CHECK_ID).set({ acks }).commit()
  } catch (err) {
    console.error('restoreTranslationAction', err)
    return answer('Enregistrement impossible dans Sanity. Réessayez dans un instant.', 'warning')
  }
  await answer('La page est remise à aligner.')
}

/** « C'est corrigé » : retire un point « À vérifier » de la liste (il reste dans Sanity avec sa date, `doneAt`). */
export async function closeTranslationNoteAction(formData: FormData) {
  await requireStaff()
  const key = String(formData.get('key') || '')
  if (!/^[\w-]{1,60}$/.test(key)) return answer('Page introuvable.', 'warning')
  if (!process.env.SANITY_API_WRITE_TOKEN) return answer('Clé d’écriture Sanity absente du serveur (SANITY_API_WRITE_TOKEN).', 'warning')

  try {
    await sanityTranslationClient(true).patch(TRANSLATION_CHECK_ID).set({ [`notes[_key=="${key}"].doneAt`]: new Date().toISOString() }).commit()
  } catch (err) {
    console.error('closeTranslationNoteAction', err)
    return answer('Enregistrement impossible dans Sanity. Réessayez dans un instant.', 'warning')
  }
  await answer('Noté : c’est corrigé.')
}

/**
 * « Préparer l'alignement automatique » : reporte la dernière modification dans un brouillon de chaque autre langue
 * (src/lib/auto-align.ts). Rien n'est publié : relecture et Publish dans Studio.
 */
export async function prepareAlignmentAction(formData: FormData) {
  await requireStaff()
  const group = String(formData.get('group') || '').slice(0, 200)
  if (!/^(page|legal):.+/.test(group)) return answer('Page introuvable.', 'warning')
  if (!process.env.SANITY_API_WRITE_TOKEN) return answer('Clé d’écriture Sanity absente du serveur (SANITY_API_WRITE_TOKEN).', 'warning')
  try {
    await prepareAlignment(group)
  } catch (err) {
    console.error('prepareAlignmentAction', err)
    return answer('Alignement impossible pour le moment. Réessayez dans un instant.', 'warning')
  }
  // Le détail (reporté, à traduire, à faire à la main) s'affiche sous la page concernée
  await answer('Alignement préparé : le détail est sous la page. Relisez dans Studio, puis Publish.')
}
