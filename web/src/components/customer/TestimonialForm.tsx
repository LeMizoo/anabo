'use client'

import { useEffect, useState } from 'react'
import { useFormState, useFormStatus } from 'react-dom'
import { CheckCircle2, MessageSquareQuote, Star } from 'lucide-react'
import { submitCustomerTestimonial, type TestimonialFormState } from '@/lib/customer-testimonial-actions'
import { TESTIMONIAL_LIMITS } from '@/lib/testimonial-limits'
import { useCopy } from '@/lib/use-copy'
import { fill } from '@/lib/copy'
import { keepOnRefusal } from '@/lib/keep-on-refusal'

type Lang = 'fr' | 'en' | 'it'


type Props = {
  locale: string
  reference: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | null
  defaults: { authorName: string; authorCountry: string; rating: number; content: string }
}

function SubmitButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-full bg-[#13302A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#13302A]/90 disabled:opacity-60">
      <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
      {pending ? pendingLabel : label}
    </button>
  )
}

/** Témoignage d'un voyage confirmé ou terminé, depuis l'espace « Mes voyages ». */
export function TestimonialForm({ locale, reference, status, defaults }: Props) {
  const lang: Lang = locale === 'en' || locale === 'it' ? locale : 'fr'
  const t = useCopy('testimonialFormUi')
  const [state, action] = useFormState<TestimonialFormState, FormData>(submitCustomerTestimonial, { ok: false, error: null })
  const [open, setOpen] = useState(status === 'REJECTED')
  const [rating, setRating] = useState(defaults.rating || 5)
  const [length, setLength] = useState(defaults.content.length)

  useEffect(() => {
    if (state.ok) setOpen(false)
  }, [state])

  const shownStatus = state.ok ? 'PENDING' : status
  const fieldId = (name: string) => `tm-${reference}-${name}`

  return (
    <div className="border-t border-ink/10 bg-[#FBF8F3] px-5 py-4 sm:px-6">
      {state.ok && (
        <p role="status" className="mb-3 flex items-start gap-2 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {t.thanks}
        </p>
      )}
      {!state.ok && shownStatus === 'PENDING' && <p className="text-sm text-ink/75">{t.pending}</p>}
      {shownStatus === 'APPROVED' && (
        <p className="flex items-start gap-2 text-sm font-medium text-green-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {t.published}
        </p>
      )}
      {shownStatus === 'REJECTED' && !open && <p className="text-sm text-ink/75">{t.rejected}</p>}

      {shownStatus !== 'APPROVED' && !open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`inline-flex items-center gap-2 text-sm font-semibold text-[#13302A] underline underline-offset-4 ${shownStatus ? 'mt-2' : ''}`}
        >
          <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
          {shownStatus ? t.edit : t.open}
        </button>
      )}

      {open && shownStatus !== 'APPROVED' && (
        <form ref={keepOnRefusal} action={action} className="space-y-4">
          <h3 className="flex items-center gap-2 text-base font-semibold text-[#13302A]">
            <MessageSquareQuote className="h-5 w-5" aria-hidden="true" />
            {t.open}
          </h3>
          {shownStatus === 'REJECTED' && <p className="text-sm text-ink/75">{t.rejected}</p>}
          <p className="text-sm leading-6 text-ink/70">{t.intro}</p>
          <input type="hidden" name="reference" value={reference} />
          <input type="hidden" name="locale" value={lang} />

          <fieldset>
            <legend className="text-sm font-semibold text-ink">{t.rating}</legend>
            <div className="mt-1.5 flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="cursor-pointer rounded-md p-0.5 focus-within:ring-2 focus-within:ring-accent">
                  <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" />
                  <Star className={`h-7 w-7 transition ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-ink/25'}`} aria-hidden="true" />
                  <span className="sr-only">{fill(n > 1 ? t.stars : t.star, { n })}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor={fieldId('content')} className="text-sm font-semibold text-ink">{t.content}</label>
            <textarea
              id={fieldId('content')}
              name="content"
              required
              rows={6}
              minLength={TESTIMONIAL_LIMITS.contentMin}
              maxLength={TESTIMONIAL_LIMITS.contentMax}
              defaultValue={defaults.content}
              onChange={(event) => setLength(event.target.value.trim().length)}
              className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm leading-6 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
            <p className={`mt-1 text-xs ${length > 0 && length < TESTIMONIAL_LIMITS.contentMin ? 'text-amber-700' : 'text-ink/55'}`}>
              {fill(t.contentHint, { min: TESTIMONIAL_LIMITS.contentMin })} · {length}/{TESTIMONIAL_LIMITS.contentMax}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={fieldId('name')} className="text-sm font-semibold text-ink">{t.name}</label>
              <input
                id={fieldId('name')}
                name="authorName"
                required
                minLength={TESTIMONIAL_LIMITS.nameMin}
                maxLength={TESTIMONIAL_LIMITS.nameMax}
                defaultValue={defaults.authorName}
                className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-4 py-2.5 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
              <p className="mt-1 text-xs text-ink/55">{t.nameHint}</p>
            </div>
            <div>
              <label htmlFor={fieldId('country')} className="text-sm font-semibold text-ink">{t.country}</label>
              <input
                id={fieldId('country')}
                name="authorCountry"
                maxLength={TESTIMONIAL_LIMITS.countryMax}
                defaultValue={defaults.authorCountry}
                className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-4 py-2.5 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>
          </div>

          <label className="flex items-start gap-3 text-sm text-ink/80">
            <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 shrink-0 rounded border-ink/30 accent-[#13302A]" />
            <span>{t.consent}</span>
          </label>

          {state.error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{state.error}</p>}
          <SubmitButton label={shownStatus ? t.update : t.send} pendingLabel={t.sending} />
        </form>
      )}
    </div>
  )
}
