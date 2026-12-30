import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AdminSidebar } from '@/components/admin/AdminSidebar'
import { AdminSectionTabs } from '@/components/admin/AdminSectionTabs'
import { AdminPageGuide } from '@/components/admin/AdminPageGuide'
import { AdminTopBar } from '@/components/admin/AdminTopBar'
import { AdminToast } from '@/components/admin/AdminToast'
import { AdminWakeUp } from '@/components/admin/AdminWakeUp'
import { AdminAutoRefresh } from '@/components/admin/AdminAutoRefresh'
import { AdminBackToTop } from '@/components/admin/AdminBackToTop'
import { AdminSearch } from '@/components/admin/AdminSearch'
import { getAdminHeaderStats } from '@/lib/admin-header-stats'
import { InstallPrompt } from '@/components/ui/InstallPrompt'
import { getAdminAlerts } from '@/lib/admin-alerts'
import { canAccessPath, getCurrentAdmin, isStaff } from '@/lib/admin-access'
import { getAdminLang } from '@/lib/admin-lang'
import { AdminTranslator } from '@/components/admin/AdminTranslator'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Compte relu en base : un compte désactivé ou supprimé est déconnecté immédiatement.
  const user = await getCurrentAdmin()
  if (!user) redirect('/admin/login')

  // Un compte Chauffeur n'accède qu'à ses voyages et à son compte.
  const pathname = (await headers()).get('x-admin-pathname') || ''
  if (!canAccessPath(user.role, pathname)) redirect('/admin/planning')

  const userRole = user.role
  const alerts = isStaff(user.role) ? await getAdminAlerts() : null
  const lang = await getAdminLang()
  // Chiffres clés en miniature dans la barre du haut (équipe seulement ; un chauffeur ne voit que la saison)
  const headerStats = isStaff(user.role) ? await getAdminHeaderStats() : null

  return (
    <div lang={lang} data-admin-i18n={lang === 'en' ? '' : undefined} className="flex min-h-screen bg-cream-light">
      {/* Anglais : la page reste masquée jusqu’à la traduction de l’affichage (3 s au plus) */}
      {lang === 'en' && <style>{`html:not(.admin-i18n-ready) [data-admin-i18n]{visibility:hidden;animation:admin-i18n-show 0s 3s forwards}@keyframes admin-i18n-show{to{visibility:visible}}`}</style>}
      <AdminTranslator lang={lang} />
      <AdminSidebar userRole={userRole} alerts={alerts} lang={lang} />
      {/* pt-28 sur mobile pour laisser passer la barre du menu et celle des chiffres clés. Pas d’overflow ici : c’est la fenêtre qui défile, ce qui permet aux barres « sticky » de rester visibles. */}
      <main className="min-w-0 flex-1 w-full p-4 pt-28 short:pt-[4.5rem] md:pt-8 md:p-8">
        {/* Ancres (#paiements…) : laissent la place aux barres fixes du haut */}
        <style>{`html{scroll-padding-top:6.5rem}@media(max-height:499px){html{scroll-padding-top:4rem}}@media(min-width:768px) and (min-height:500px){html{scroll-padding-top:3.5rem}}`}</style>
        <AdminTopBar stats={headerStats} lang={lang} />
        <AdminSectionTabs role={userRole} alerts={alerts} lang={lang} />
        <AdminPageGuide role={userRole} lang={lang} />
        {children}
      </main>
      {/* Messages de confirmation après une action ; recherche rapide (Ctrl+K) pour l'équipe */}
      <AdminToast />
      {/* Débloque l'écran quand une page reçue tarde à s'afficher */}
      <AdminWakeUp />
      <AdminAutoRefresh />
      <AdminBackToTop />
      {isStaff(user.role) && <AdminSearch />}
      {/* Proposé une fois connecté seulement (pas sur la page de connexion). */}
      <InstallPrompt
        storageKey="anabo-install-admin"
        icon="/app-icons/admin-192.png"
        title="Installer ANABO Admin"
        text="Ajoutez l’Admin à votre écran d’accueil : il s’ouvre en un geste, en plein écran, avec les notifications."
        installLabel="Installer"
        laterLabel="Plus tard"
        iosText="Sur iPhone ou iPad : touchez le bouton Partager, puis « Sur l’écran d’accueil »."
        iosOkLabel="J’ai compris"
      />
    </div>
  )
}