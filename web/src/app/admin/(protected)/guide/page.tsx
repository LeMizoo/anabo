import { redirect } from 'next/navigation'
import { getCurrentAdmin, isStaff } from '@/lib/admin-access'
import { getAdminLang } from '@/lib/admin-lang'
import { tr } from '@/lib/admin-lang-shared'
import { ADMIN_TASKS } from '@/lib/admin-tasks'
import { AdminGuideIndex } from '@/components/admin/AdminGuideIndex'

export const dynamic = 'force-dynamic'

/** Guide global : toutes les tâches de l'Admin, avec un lien direct vers chacune. */
export default async function AdminGuidePage() {
  const admin = await getCurrentAdmin()
  if (!admin) redirect('/admin/login')
  if (!isStaff(admin.role)) redirect('/admin/planning')
  const lang = await getAdminLang()
  const tasks = ADMIN_TASKS.filter((t) => !t.superOnly || admin.role === 'SUPER_ADMIN')

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">{tr(lang, 'Guide de l’Admin', 'Admin guide')}</h1>
        <p className="mt-1 text-sm text-gray-600">
          {tr(lang, 'Choisissez ce que vous voulez faire : « Y aller » vous emmène directement au bon endroit. Pour une tâche sur une demande, choisissez la demande : sa fiche s’ouvre au bon bloc. « Comment remplir » explique le formulaire champ par champ.', 'Pick what you want to do: “Go” takes you straight to the right place. For a task on a request, pick the request: its file opens at the right block. “How to fill it in” explains the form field by field.')}
        </p>
      </header>
      <AdminGuideIndex tasks={tasks} lang={lang} role={admin.role} />
      <p id="langue" className="scroll-mt-24 rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-sm text-blue-950">
        {tr(lang, 'Chaque page garde aussi son propre guide en haut (« Afficher le guide »). La langue de l’Admin se change en bas du menu (« Langue, thème, liens ») ; les e-mails et documents des clients restent dans leur langue.', 'Each page also keeps its own guide at the top (“Show the guide”). The Admin language is changed at the bottom of the menu (“Language, theme, links”); client emails and documents stay in their language.')}
      </p>
    </div>
  )
}
