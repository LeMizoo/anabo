'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Search } from 'lucide-react'
import { pick, TASK_GROUPS, type AdminTask } from '@/lib/admin-tasks'
import { tr, type AdminLang } from '@/lib/admin-lang-shared'

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Liste des tâches du guide global, filtrable en tapant quelques mots. */
export function AdminGuideIndex({ tasks, lang }: { tasks: AdminTask[]; lang: AdminLang }) {
  const [query, setQuery] = useState('')
  const shown = useMemo(() => {
    const words = normalize(query).split(/\s+/).filter(Boolean)
    if (!words.length) return tasks
    return tasks.filter((t) => {
      const text = normalize([...t.title, ...t.steps.flat()].join(' '))
      return words.every((w) => text.includes(w))
    })
  }, [query, tasks])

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
                  <h3 className="font-semibold text-gray-900">{pick(lang, t.title)}</h3>
                  <ol className="mt-2 flex-1 list-decimal space-y-1 pl-5 text-[13px] leading-relaxed text-gray-700">
                    {t.steps.map((s) => <li key={s[0]}>{pick(lang, s)}</li>)}
                  </ol>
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
