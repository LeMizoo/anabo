import { cookies } from 'next/headers'
import { ADMIN_LANG_COOKIE, isAdminLang, type AdminLang } from '@/lib/admin-lang-shared'

/** Langue de l'Admin choisie sur cet appareil (français par défaut). */
export async function getAdminLang(): Promise<AdminLang> {
  const saved = (await cookies()).get(ADMIN_LANG_COOKIE)?.value
  return isAdminLang(saved) ? saved : 'fr'
}
