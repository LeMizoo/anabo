'use client'

import { useState, type ReactNode } from 'react'
import { BUDGETS, INTERESTS } from '@/lib/trip-preferences'
import { useCopy } from '@/lib/use-copy'

type Lang = 'fr' | 'en' | 'it'


/** Centres d'intérêt (cases) et budget (choix unique) de la demande de devis. children : suite affichée d'après les choix. */
export function TripPreferencesFields({ locale, children }: { locale: string; children?: (choice: { interests: string[]; budget: string }) => ReactNode }) {
  const [interests, setInterests] = useState<string[]>([])
  const [budget, setBudget] = useState('')
  const lang: Lang = locale === 'en' || locale === 'it' ? locale : 'fr'
  const t = useCopy('tripPreferencesUi')
  const chip = 'cursor-pointer select-none rounded-full border border-ink/15 bg-white/80 px-3.5 py-2 text-sm text-ink transition hover:border-accent/50 has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent'
  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-1 block text-sm font-semibold text-ink">{t.interests}</legend>
        <p className="mb-3 text-xs text-ink/60">{t.interestsHint}</p>
        <div className="flex flex-wrap gap-2">
          {INTERESTS.map((i) => (
            <label key={i.code} className={chip}>
              <input type="checkbox" name="interests" value={i.code} checked={interests.includes(i.code)} onChange={(e) => { const on = e.target.checked; setInterests((prev) => (on ? [...prev, i.code] : prev.filter((c) => c !== i.code))) }} className="sr-only" />
              {t[`interest_${i.code}`] || i.label[lang]}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1 block text-sm font-semibold text-ink">{t.budget}</legend>
        <p className="mb-3 text-xs text-ink/60">{t.budgetHint}</p>
        <div className="flex flex-wrap gap-2">
          {BUDGETS.map((b) => (
            <label key={b.code} className={chip}>
              <input type="radio" name="budget" value={b.code} checked={budget === b.code} onChange={() => setBudget(b.code)} className="sr-only" />
              {t[`budget_${b.code.replace(/-/g, '_')}`] || b.label[lang]}
            </label>
          ))}
        </div>
      </fieldset>
      {children?.({ interests, budget })}
    </div>
  )
}
