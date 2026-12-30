'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Search } from 'lucide-react'
import { pick, TASK_GROUPS, type AdminTask } from '@/lib/admin-tasks'
import { formsByIds, formSearchText } from '@/lib/admin-forms'
import { AdminFormHelp } from '@/components/admin/AdminFormHelp'
import { noBreak } from '@/lib/typography'
import { tr, type AdminLang } from '@/lib/admin-lang-shared'

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/**
 * Liste des tâches du guide global, filtrable en tapant quelques mots. Chaque formulaire d'une tâche est expliqué champ par champ ;
 * un mot trouvé seulement dans un formulaire (« immatriculation », « remise »…) l'ouvre directement.
 */
export function AdminGuideIndex({ tasks, lang, role }: { tasks: AdminTask[]; lang: AdminLang; role: string }) {
  const [query, setQuery] = useState('')
  const shown = useMemo(() => {
    const words = normalize(query).split(/\s+/).filter(Boolean)
    const has = (text: string) => words.every((w) => normalize(text).includes(w))
    return tasks.flatMap((t) => {
      const forms = formsByIds(t.forms ?? [], role)
      if (!words.length || has([...t.title, ...t.steps.flat()].join(' '))) return [{ ...t, forms, found: [] as string[] }]
      const found = forms.filter((form) => has(formSearchText(form))).map((form) => form.id)
      return found.length ? [{ ...t, forms, found }] : []
    })
  }, [query, tasks, role])

  return (
    <div className="space-y-6">
      <label className="relative block">
        <span className="sr-only">{tr(lang, 'Rechercher une tâche', 'Search a task')}</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tr(lang, 'Que voulez-vous faire ? (ex. paiement, appeler, devis)', 'What do you want to do? (e.g. payment, call, quote)')}
          className="w-full rounded-xl border border-gray-300 bg-white py-3 pl-10 pr-3 text-sm shadow-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
        />
      </label>

      {shown.length === 0 && <p className="text-sm text-gray-500">{tr(lang, 'Aucune tâche ne correspond.', 'No matching task.')}</p>}

      {(Object.keys(TASK_GROUPS) as AdminTask['group'][]).map((group) => {
        const items = shown.filter((t) => t.group === group)
        if (!items.length) return null
        return (
          <section key={group} aria-labelledby={`guide-${group}`}>
            <h2 id={`guide-${group}`} className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">{pick(lang, TASK_GROUPS[group])}</h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {items.map((t) => (
                <li key={t.id} id={`tache-${t.id}`} className="flex scroll-mt-24 flex-col rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                  <h3 className="font-semibold text-gray-900">{noBreak(pick(lang, t.title))}</h3>
                  <ol className="mt-2 flex-1 list-decimal space-y-1 pl-5 text-[13px] leading-relaxed text-gray-700">
                    {t.steps.map((s) => <li key={s[0]}>{noBreak(pick(lang, s))}</li>)}
                  </ol>
                  {t.forms.length > 0 && (
                    <div className="mt-3">
                      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">{tr(lang, 'Comment remplir', 'How to fill it in')}</p>
                      <div className="space-y-1.5">
                        {t.forms.map((form) => <AdminFormHelp key={form.id} form={form} lang={lang} open={t.found.includes(form.id)} />)}
                      </div>
                    </div>
                  )}
                  <Link href={t.href} className="mt-3 inline-flex items-center gap-1.5 self-start rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-white hover:opacity-90">
                    {tr(lang, 'Y aller', 'Go')}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
