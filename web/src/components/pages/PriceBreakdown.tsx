/**
 * « Détail du prix » : transparence totale sur le montant (fiche circuit et estimation du devis).
 * Chaque poste est affiché avec son calcul ; la somme est égale au total. C'est Vonjy qui parle, vouvoiement.
 * Textes : « Textes du site » (priceBreakdown), sinon ceux du code ; utilisable côté serveur et côté client.
 */
import { breakdownRows, breakdownTexts, type PublicPriceBreakdown } from '@/lib/price-breakdown'
import { useCopy } from '@/lib/use-copy'

export function PriceBreakdown({ breakdown: b, locale, open = false, className = '' }: { breakdown: PublicPriceBreakdown; locale: string; open?: boolean; className?: string }) {
  const copy = useCopy('priceBreakdown')
  const { lang, rows, total } = breakdownRows(b, locale, copy)
  const t = breakdownTexts(lang, copy)

  return (
    <details open={open} className={`group rounded-xl border border-ink/10 bg-cream/40 text-left ${className}`} data-testid="price-breakdown">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-2.5 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
        {t.title}
        <span aria-hidden="true" className="text-ink/60 transition group-open:rotate-180">▾</span>
      </summary>
      <div className="border-t border-ink/10 px-4 py-3 text-[0.8rem] leading-5 text-ink/80">
        <p className="mb-2 text-ink/60">{t.intro}</p>
        <dl className="space-y-2">
          {rows.map((r) => (
            <div key={r.label} className="flex items-start justify-between gap-3">
              <dt>
                {r.label}
                {r.help && <span className="block text-[0.75rem] text-ink/55">{r.help}</span>}
              </dt>
              <dd className="shrink-0 text-right font-semibold text-ink">{r.amount}</dd>
            </div>
          ))}
          <div className="flex items-baseline justify-between gap-3 border-t border-ink/10 pt-2 text-sm">
            <dt className="font-semibold text-ink">{t.total}</dt>
            <dd className="font-bold text-ink">{total}</dd>
          </div>
        </dl>
        <p className="mt-2 text-[0.75rem] text-ink/55">{t.notIncluded}</p>
      </div>
    </details>
  )
}
