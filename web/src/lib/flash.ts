import { revalidatePath } from 'next/cache'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { adminErrorMessage } from '@/lib/admin-error'

/** Cookie lu par AdminToast (non httpOnly : le navigateur l'efface après affichage). */
export const FLASH_COOKIE = 'admin-flash'

/**
 * Message de confirmation affiché en bas de l'écran de l'Admin après une action
 * (« 2 demandes classées en test », « Paiement enregistré »…). À appeler juste avant backTo() ou redirect().
 * tone « warning » : l'action n'a pas tout fait (préfixe « ! » lu par AdminToast).
 */
export async function flash(message: string, tone: 'ok' | 'warning' = 'ok') {
  try {
    ;(await cookies()).set(FLASH_COOKIE, encodeURIComponent((tone === 'warning' ? '!' : '') + message.slice(0, 240)), { path: '/', maxAge: 60, sameSite: 'lax' })
  } catch {
    // Hors d'une action serveur (lecture seule) : pas de message, sans conséquence
  }
}

/**
 * Réponse à un clic sur une page de l'Admin : la page se met à jour sur place et le message s'affiche en bas de l'écran.
 * À utiliser au lieu d'un redirect() vers la même page avec le message dans l'adresse : la page pouvait rester vide
 * (constaté le 30/12/2026 : Utilisateurs, Chauffeurs, Promotions, Paiement, Pages à aligner).
 */
export async function answerOnPage(path: string, message: string, isError = false) {
  await flash(message, isError ? 'warning' : 'ok')
  revalidatePath(path)
}

/**
 * Fin d'une action : si l'on est déjà sur la page visée, elle se met à jour sur place (un redirect() vers la même page
 * pouvait la laisser vide) ; sinon, on y va.
 */
export async function backTo(target: string) {
  const path = target.split(/[?#]/)[0]
  if ((await headers()).get('x-admin-pathname') !== path) redirect(target)
  revalidatePath(path)
}

/**
 * Enveloppe l'action d'un formulaire de l'Admin. Valeur refusée (AdminError) : le motif s'affiche en bas de l'écran et
 * la page ne bouge pas, saisie comprise (voir AdminToast). Avant, la page était remplacée par un message d'erreur et
 * tout était à retaper. Les autres erreurs et les redirections passent telles quelles.
 */
export const formAction = (save: (formData: FormData) => Promise<unknown>) => async (formData: FormData) => {
  try {
    await save(formData)
  } catch (error) {
    const refusal = adminErrorMessage(error)
    if (!refusal) throw error
    await flash(refusal, 'warning')
  }
}

/** « 1 demande archivée » / « 3 demandes archivées » */
export const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`
