import { Check, Mail, MessageCircle, PhoneCall } from 'lucide-react'
import { tr, type AdminLang } from '@/lib/admin-lang-shared'

export type NextStepAction = { label: string; href: string; kind?: 'tel' | 'whatsapp' | 'mail' | 'link' }

export type NextStepData = {
  steps: { label: string; done: boolean }[]
  /** Index de l'étape en cours (steps.length = tout est fait ; null = dossier clos). */
  current: number | null
  title: string
  text?: string
  /** Questions à poser au client pendant l'appel (seulement ce qui manque). */
  questions?: string[]
  primary?: NextStepAction
  secondary?: NextStepAction[]
  /** Autres actions en attente (hors action principale). */
  others?: { label: string; href: string; tone: 'todo' | 'wait' }[]
  lastExchange?: string | null
}

const icon = (kind?: NextStepAction['kind']) =>
  kind === 'tel' ? <PhoneCall className="h-4 w-4" aria-hidden="true" /> : kind === 'whatsapp' ? <MessageCircle className="h-4 w-4" aria-hidden="true" /> : kind === 'mail' ? <Mail className="h-4 w-4" aria-hidden="true" /> : null

const external = (kind?: NextStepAction['kind']) => kind === 'whatsapp'

/**
 * « Étape en cours » en tête de la fiche d'une demande : où en est le dossier (6 étapes),
 * ce qu'il faut faire maintenant (un bouton principal) et, s'il manque des informations, l'appel au client.
 */
export function NextStepCard({ data, lang }: { data: NextStepData; lang: AdminLang }) {
  const { steps, current } = data
  return (
    <section id="etape" className="scroll-mt-24 rounded-2xl border-2 border-accent/40 bg-white p-5 shadow-sm print:hidden" aria-labelledby="next-step-title">
      <ol className="mb-4 grid grid-cols-3 gap-1.5 sm:grid-cols-6" aria-label={tr(lang, 'Étapes du dossier', 'File steps')}>
        {steps.map((s, i) => {
          const isCurrent = current === i
          return (
            <li
              key={s.label}
              aria-current={isCurrent ? 'step' : undefined}
              className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold leading-tight sm:text-xs ${s.done ? 'bg-green-50 text-green-800' : isCurrent ? 'bg-accent text-white' : 'bg-gray-50 text-gray-500'}`}
            >
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] ${s.done ? 'bg-green-600 text-white' : isCurrent ? 'bg-white text-accent' : 'bg-gray-200 text-gray-600'}`}>
                {s.done ? <Check className="h-3 w-3" aria-hidden="true" /> : i + 1}
              </span>
              <span>{s.label}</span>
            </li>
          )
        })}
      </ol>

      <p className="text-xs font-semibold uppercase tracking-wide text-accent">
        {current === null ? tr(lang, 'Dossier clos', 'File closed') : current >= steps.length ? tr(lang, 'Tout est fait', 'All done') : tr(lang, `Étape ${current + 1} sur ${steps.length} · à faire maintenant`, `Step ${current + 1} of ${steps.length} · to do now`)}
      </p>
      <h2 id="next-step-title" className="mt-1 text-lg font-bold text-gray-900">{data.title}</h2>
      {data.text && <p className="mt-1 text-sm text-gray-700">{data.text}</p>}

      {data.questions && data.questions.length > 0 && (
        <div className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
          <p className="font-semibold">{tr(lang, 'À lui demander pendant l’appel :', 'Ask during the call:')}</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {data.questions.map((q) => <li key={q}>{q}</li>)}
          </ul>
        </div>
      )}

      {(data.primary || data.secondary?.length) && (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {data.primary && (
            <a
              href={data.primary.href}
              {...(external(data.primary.kind) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-base font-bold text-white shadow hover:opacity-90"
            >
              {icon(data.primary.kind)}
              {data.primary.label}
            </a>
          )}
          {data.secondary?.map((a) => (
            <a
              key={a.href + a.label}
              href={a.href}
              {...(external(a.kind) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold ${a.kind === 'whatsapp' ? 'border-green-300 bg-green-50 text-green-800 hover:bg-green-100' : 'border-gray-300 bg-white text-gray-800 hover:bg-gray-50'}`}
            >
              {icon(a.kind)}
              {a.label}
            </a>
          ))}
        </div>
      )}

      {data.others && data.others.length > 0 && (
        <div className="mt-4 border-t border-gray-100 pt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{tr(lang, 'Aussi en attente', 'Also pending')}</p>
          <ul className="mt-1.5 space-y-1">
            {data.others.map((a) => (
              <li key={a.label}>
                <a href={a.href} className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-medium ${a.tone === 'todo' ? 'bg-accent/10 text-ink hover:bg-accent/20' : 'bg-gray-50 text-gray-700 hover:bg-gray-100'}`}>
                  <span>{a.tone === 'todo' ? '→ ' : '⏳ '}{a.label}</span>
                  <span aria-hidden="true" className="text-accent">›</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {data.lastExchange && <p className="mt-3 border-t border-gray-100 pt-3 text-xs text-gray-600">{data.lastExchange}</p>}
    </section>
  )
}
