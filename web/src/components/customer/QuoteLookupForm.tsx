'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { ArrowRight, LoaderCircle, Search } from 'lucide-react'
import { lookupQuoteAction, type QuoteLookupState } from '@/lib/quote-lookup-actions'

const COPY = {
  fr: {
    title: 'Suivre ma demande',
    intro: 'Saisissez la référence de votre demande (dans l’e-mail de confirmation) et l’adresse e-mail utilisée.',
    reference: 'Référence',
    email: 'E-mail de la demande',
    submit: 'Voir ma demande',
    invalid: 'Vérifiez la référence (format AR-…) et l’adresse e-mail.',
    notFound: 'Aucune demande ne correspond à cette référence et à cette adresse e-mail.',
    tooMany: 'Trop d’essais. Réessayez dans quelques minutes ou contactez-moi.',
  },
  en: {
    title: 'Track my request',
    intro: 'Enter your request reference (in the confirmation email) and the email address you used.',
    reference: 'Reference',
    email: 'Email used for the request',
    submit: 'View my request',
    invalid: 'Check the reference (AR-… format) and the email address.',
    notFound: 'No request matches this reference and email address.',
    tooMany: 'Too many attempts. Try again in a few minutes or contact me.',
  },
  it: {
    title: 'Seguite la vostra richiesta',
    intro: 'Inserite il riferimento della richiesta (nell’e-mail di conferma) e l’indirizzo e-mail utilizzato.',
    reference: 'Riferimento',
    email: 'E-mail della richiesta',
    submit: 'Vedete la vostra richiesta',
    invalid: 'Controllate il riferimento (formato AR-…) e l’indirizzo e-mail.',
    notFound: 'Nessuna richiesta corrisponde a questo riferimento e a questo indirizzo e-mail.',
    tooMany: 'Troppi tentativi. Riprova tra qualche minuto o contattami.',
  },
}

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
  const text = COPY[locale]
  const [state, formAction] = useFormState<QuoteLookupState, FormData>(lookupQuoteAction, { error: null })
  const input = 'mt-1 w-full rounded-xl border border-ink/15 bg-white px-4 py-2.5 text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20'

  return (
    <form action={formAction} className={`rounded-2xl border border-ink/10 bg-white p-6 shadow-sm ${className}`} data-testid="quote-lookup">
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
