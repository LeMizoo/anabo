'use client'

import { BUDGETS, INTERESTS } from '@/lib/trip-preferences'

type Lang = 'fr' | 'en' | 'it'

const TEXT: Record<Lang, { interests: string; interestsHint: string; budget: string; budgetHint: string }> = {
  fr: { interests: 'Vos centres d’intérêt (facultatif)', interestsHint: 'Cochez ce qui vous fait envie : j’adapte l’itinéraire.', budget: 'Votre budget par personne, hors vols (facultatif)', budgetHint: 'Pour vous proposer le voyage le plus juste.' },
  en: { interests: 'Your interests (optional)', interestsHint: 'Tick what appeals to you: I adapt the itinerary.', budget: 'Your budget per person, excluding flights (optional)', budgetHint: 'So I can suggest the trip that suits you best.' },
  it: { interests: 'I vostri interessi (facoltativo)', interestsHint: 'Selezionate ciò che vi piace: adatto l’itinerario.', budget: 'Il vostro budget a persona, voli esclusi (facoltativo)', budgetHint: 'Per proporvi il viaggio più adatto.' },
}

/** Centres d'intérêt (cases) et budget (choix unique) de la demande de devis. */
export function TripPreferencesFields({ locale }: { locale: string }) {
  const lang: Lang = locale === 'en' || locale === 'it' ? locale : 'fr'
  const t = TEXT[lang]
  const chip = 'cursor-pointer select-none rounded-full border border-ink/15 bg-white/80 px-3.5 py-2 text-sm text-ink transition hover:border-accent/50 has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent'
  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-1 block text-sm font-semibold text-ink">{t.interests}</legend>
        <p className="mb-3 text-xs text-ink/60">{t.interestsHint}</p>
        <div className="flex flex-wrap gap-2">
          {INTERESTS.map((i) => (
            <label key={i.code} className={chip}>
              <input type="checkbox" name="interests" value={i.code} className="sr-only" />
              {i.label[lang]}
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
              <input type="radio" name="budget" value={b.code} className="sr-only" />
              {b.label[lang]}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  )
}
