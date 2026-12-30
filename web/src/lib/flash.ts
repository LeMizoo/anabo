import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'

/** Cookie lu par AdminToast (non httpOnly : le navigateur l'efface après affichage). */
export const FLASH_COOKIE = 'admin-flash'

/**
 * Message de confirmation affiché en bas de l'écran de l'Admin après une action
 * (« 2 demandes classées en test », « Paiement enregistré »…). À appeler juste avant redirect().
 * tone « warning » : l'action n'a pas tout fait (préfixe « ! » lu par AdminToast).
 */
export async function flash(message: string, tone: 'ok' | 'warning' = 'ok') {
  try {
    ;(await cookies()).set(FLASH_COOKIE, encodeURIComponent((tone === 'warning' ? '!' : '') + message.slice(0, 160)), { path: '/', maxAge: 60, sameSite: 'lax' })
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

/** « 1 demande archivée » / « 3 demandes archivées » */
export const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`
