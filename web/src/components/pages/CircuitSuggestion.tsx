'use client'

import { useState } from 'react'
import { ArrowUpRight, Check, Loader2, MapPinned, Sparkles } from 'lucide-react'
import type { CircuitSuggestion as Suggestion } from '@/lib/circuit-suggestion'
import { INTERESTS } from '@/lib/trip-preferences'
import { fill } from '@/lib/copy'
import { useCopy } from '@/lib/use-copy'

type Props = {
  locale: 'fr' | 'en' | 'it'
  interests: string[]
  budget: string
  travellers: number
  circuits: { slug: string; title: string }[]
  stopsOf: (slug: string) => string[] | undefined
  selected: string
  onSelectAction: (slug: string) => void
}

/**
 * « Trouve-moi un circuit » : facultatif, proposé dès qu'une envie est cochée. Montre jusqu'à trois circuits ;
 * « Choisir » remplit le circuit principal de la demande. À remonter (key) quand les envies changent.
 */
export function CircuitSuggestion({ locale, interests, budget, travellers, circuits, stopsOf, selected, onSelectAction }: Props) {
  const t = useCopy('tripPreferencesUi')
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [results, setResults] = useState<(Suggestion & { title: string })[] | null>(null)

  const find = async () => {
    setState('loading')
    try {
      const query = new URLSearchParams({ envies: interests.join(), budget, voyageurs: String(travellers) })
      const response = await fetch(`/api/circuit-suggestions?${query}`)
      if (!response.ok) throw new Error(String(response.status))
      const { circuits: found } = (await response.json()) as { circuits: Suggestion[] }
      setResults(found.flatMap((s) => {
        const title = circuits.find((c) => c.slug === s.slug)?.title
        return title ? [{ ...s, title }] : []
      }))
      setState('idle')
    } catch {
      setState('error')
    }
  }

  const label = (code: string) => t[`interest_${code}`] || INTERESTS.find((i) => i.code === code)?.label[locale] || code
  const amount = (value: number, currency: string) =>
    new Intl.NumberFormat(locale === 'en' ? 'en-GB' : locale === 'it' ? 'it-IT' : 'fr-FR', { style: 'currency', currency, maximumFractionDigits: 0 }).format(value)

  return (
    <div className="mt-5 rounded-2xl border border-accent/30 bg-accent/5 p-4" data-testid="circuit-suggestion">
      {!results && (
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink/75">{t.suggest_hint}</p>
          <button type="button" onClick={find} disabled={state === 'loading'} className="btn-ink w-full shrink-0 disabled:opacity-60 sm:w-auto">
            {state === 'loading' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />}
            {t.suggest_button}
          </button>
        </div>
      )}
      <div aria-live="polite">
        {state === 'error' && <p className="mt-3 text-sm text-red-700">{t.suggest_error}</p>}
        {results?.length === 0 && <p className="text-sm text-ink/75">{t.suggest_none}</p>}
        {results && results.length > 0 && (
          <>
            <p className="text-sm font-semibold text-ink">{t.suggest_title}</p>
            <ul className="mt-3 space-y-3">
              {results.map((r, index) => {
                const stops = (stopsOf(r.slug) || []).map((s) => s.replace(/, Madagascar$/, ''))
                const chosen = selected === r.slug
                return (
                  <li key={r.slug} className={`rounded-xl border bg-white p-4 ${chosen ? 'border-accent ring-1 ring-accent' : 'border-ink/10'}`}>
                    {index === 0 && <p className="mb-1 text-xs font-semibold text-accent">{t.suggest_best}</p>}
                    <p className="text-base font-semibold text-ink">{r.title}</p>
                    <p className="mt-1 text-sm text-ink/75">{fill(t.suggest_why, { list: r.matched.map(label).join(', ') })}</p>
                    {stops.length > 1 && (
                      <p className="mt-1 flex items-start gap-1.5 text-xs text-ink/65">
                        <MapPinned className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                        <span>{stops.join(' · ')}</span>
                      </p>
                    )}
                    {r.price && <p className="mt-1 text-sm text-ink/75">{fill(t.suggest_price, { days: r.price.days, amount: amount(r.price.total, r.price.currency) })}</p>}
                    {r.overBudget && <p className="mt-1 text-sm text-ink/75">{t.suggest_overBudget}</p>}
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                      <button type="button" aria-pressed={chosen} onClick={() => onSelectAction(r.slug)} className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition ${chosen ? 'bg-ink text-white' : 'bg-accent text-white hover:opacity-90'}`}>
                        {chosen && <Check className="h-4 w-4" aria-hidden="true" />}
                        {chosen ? t.suggest_chosen : t.suggest_choose}
                      </button>
                      {/* Nouvel onglet : la demande en cours n'est pas perdue */}
                      <a href={`/${locale}/${r.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-ink underline-offset-4 hover:underline">
                        {t.suggest_see}
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </a>
                    </div>
                  </li>
                )
              })}
            </ul>
            <p className="mt-3 text-xs text-ink/65">{t.suggest_free}</p>
          </>
        )}
      </div>
    </div>
  )
}
