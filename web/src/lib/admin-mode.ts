import { cookies } from 'next/headers'

/** Affichage de l'Admin : simple (l'essentiel du quotidien) ou avancé (tout). Mémorisé sur l'appareil. */
export type AdminMode = 'simple' | 'avance'
export const ADMIN_MODE_COOKIE = 'anabo-admin-mode'

/** Choix enregistré, sinon : avancé pour le super admin, simple pour les autres. */
export async function getAdminMode(role: string): Promise<AdminMode> {
  const saved = (await cookies()).get(ADMIN_MODE_COOKIE)?.value
  if (saved === 'simple' || saved === 'avance') return saved
  return role === 'SUPER_ADMIN' ? 'avance' : 'simple'
}
