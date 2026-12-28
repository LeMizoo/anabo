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

/** « 1 demande archivée » / « 3 demandes archivées » */
export const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`
