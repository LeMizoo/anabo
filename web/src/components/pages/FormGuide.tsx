'use client'

import type { ReactNode } from 'react'
import { noBreak } from '@/lib/typography'
import { useCopy } from '@/lib/use-copy'

/** Une étape du guide : même titre et même numéro que la rubrique du formulaire ; `id` : l'élément à montrer quand on la touche. */
export type GuideStep = {
  id: string
  n?: number
  title: string
  text: string
  /** required : à remplir ; optional : peut rester vide ; check : déjà rempli, à vérifier ; auto : se remplit tout seul */
  need: 'required' | 'optional' | 'check' | 'auto'
}

const NEED_CLASS: Record<GuideStep['need'], string> = {
  required: 'bg-[#13302A] text-white',
  check: 'bg-accent/10 text-accent',
  optional: 'bg-[#13302A]/10 text-[#13302A]',
  auto: 'bg-[#13302A]/10 text-[#13302A]',
}

/** Amène à une rubrique du formulaire (dans la page ou dans la fenêtre), clavier compris. */
function goTo(id: string) {
  const target = document.getElementById(id)
  if (!target) return
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' })
  target.focus({ preventScroll: true })
}

/**
 * Guide repliable en haut d'un formulaire du site : ce qu'il faut remplir, étape par étape, et ce qui se passe après l'envoi.
 * Les étapes sont fournies par le formulaire lui-même (seulement celles qui s'affichent) : le guide suit toujours l'écran.
 * C'est Vonjy qui parle, au « tu ». Mots communs aux guides : textes `quoteFormGuide`.
 */
export function FormGuide({ title, intro, steps, after, children }: { title: string; intro?: string; steps: GuideStep[]; after: string; children?: ReactNode }) {
  const g = useCopy('quoteFormGuide')
  return (
    <details className="group mb-6 rounded-2xl border border-[#13302A]/15 bg-white/70 text-left" data-testid="form-guide">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold text-[#13302A] [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#13302A]/40 text-xs">?</span>
        <span className="flex-1">{noBreak(title)}</span>
        <span className="text-xs font-medium text-[#13302A]/70 group-open:hidden">{g.show}</span>
        <span className="hidden text-xs font-medium text-[#13302A]/70 group-open:inline">{g.hide}</span>
        <span aria-hidden="true" className="text-[#13302A]/70 transition group-open:rotate-180">▾</span>
      </summary>
      <div className="space-y-4 border-t border-[#13302A]/10 px-4 py-4 text-sm leading-6 text-gray-700">
        {intro && <p>{noBreak(intro)}</p>}
        <ol className="space-y-3.5">
          {steps.map((step) => (
            <li key={step.id} className="flex gap-3">
              {step.n !== undefined && <span aria-hidden="true" className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">{step.n}</span>}
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <button type="button" onClick={() => goTo(step.id)} className="min-h-6 text-left font-semibold text-[#13302A] underline decoration-[#13302A]/30 underline-offset-4 transition hover:decoration-[#13302A]">
                    {noBreak(step.title)}
                  </button>
                  <span className={`rounded-full px-2 text-[11px] font-semibold leading-5 ${NEED_CLASS[step.need]}`}>{g[step.need]}</span>
                </p>
                <p className="mt-0.5">{noBreak(step.text)}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="rounded-xl bg-[#F6F1E9] px-3.5 py-2.5 text-[#13302A]">
          <strong className="block font-semibold">{noBreak(g.after_title)}</strong>
          {noBreak(after)}
        </p>
        {children}
      </div>
    </details>
  )
}
