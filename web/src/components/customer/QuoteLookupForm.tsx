'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { ArrowRight, LoaderCircle, Search } from 'lucide-react'
import { lookupQuoteAction, type QuoteLookupState } from '@/lib/quote-lookup-actions'
import { useCopy } from '@/lib/use-copy'
import { keepOnRefusal } from '@/lib/keep-on-refusal'


function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className="btn-ink !px-5 !py-2.5 disabled:opacity-70">
      {pending ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> : <ArrowRight aria-hidden="true" className="h-4 w-4" />}
      {label}
    </button>
  )
}

/** Accès à une demande sans compte : référence + e-mail → page de suivi (lien signé). */
export function QuoteLookupForm({ locale, className = '' }: { locale: 'fr' | 'en' | 'it'; className?: string }) {
  const text = useCopy('quoteLookup')
  const [state, formAction] = useFormState<QuoteLookupState, FormData>(lookupQuoteAction, { error: null })
  const input = 'mt-1 w-full rounded-xl border border-ink/15 bg-white px-4 py-2.5 text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20'

  return (
    <form ref={keepOnRefusal} action={formAction} className={`rounded-2xl border border-ink/10 bg-white p-6 shadow-sm ${className}`} data-testid="quote-lookup">
      <h2 className="flex items-center gap-2 text-xl font-normal text-ink">
        <Search aria-hidden="true" className="h-5 w-5 text-accent" />
        {text.title}
      </h2>
      <p className="mt-2 text-sm leading-6 text-ink/70">{text.intro}</p>
      <input type="hidden" name="locale" value={locale} />
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-ink/80">
          {text.reference}
          <input
            name="reference"
            required
            autoComplete="off"
            spellCheck={false}
            placeholder="AR-XXXXXXXX-XXXXXXXX"
            pattern="[Aa][Rr]-[A-Za-z0-9]+-[A-Fa-f0-9]+"
            className={`${input} font-mono uppercase tracking-wide placeholder:normal-case placeholder:tracking-normal`}
          />
        </label>
        <label className="text-sm font-medium text-ink/80">
          {text.email}
          <input name="email" type="email" required autoComplete="email" className={input} />
        </label>
      </div>
      {state.error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {text[state.error]}
        </p>
      )}
      <div className="mt-5">
        <SubmitButton label={text.submit} />
      </div>
    </form>
  )
}
