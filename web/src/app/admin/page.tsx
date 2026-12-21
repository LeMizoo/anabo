import { redirect } from 'next/navigation'

/** « /admin » tout court : vers le tableau de bord (qui renvoie lui-même à la connexion si besoin). */
export default function AdminIndex() {
  redirect('/admin/dashboard')
}
