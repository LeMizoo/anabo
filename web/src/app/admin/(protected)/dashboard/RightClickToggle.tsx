'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { LoaderCircle, MousePointerClick, ShieldCheck } from 'lucide-react'
import { toggleRightClickProtection, type ProtectionState } from './actions'

function Switch({ enabled }: { enabled: boolean }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      role="switch"
      aria-checked={enabled}
      aria-label="Bloquer le clic droit sur le site"
      disabled={pending}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-60 ${enabled ? 'bg-accent' : 'bg-gray-300'}`}
    >
      <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'}`}>
        {pending && <LoaderCircle className="h-3 w-3 animate-spin text-gray-500" aria-hidden="true" />}
      </span>
    </button>
  )
}

/** Interrupteur des Réglages, page « Mon compte » (SUPER_ADMIN) : blocage du clic droit sur le site public. */
export function RightClickToggle({ initial }: { initial: boolean }) {
  const [state, action] = useFormState<ProtectionState, FormData>(toggleRightClickProtection, { error: null, enabled: initial })
  const enabled = state.enabled ?? initial
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <form action={action} className="flex items-center justify-between gap-4">
        <input type="hidden" name="enabled" value={String(!enabled)} />
        <div className="flex items-start gap-3">
          <span className={`mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg ${enabled ? 'bg-accent/10 text-accent' : 'bg-gray-100 text-gray-500'}`}>
            {enabled ? <ShieldCheck className="h-5 w-5" aria-hidden="true" /> : <MousePointerClick className="h-5 w-5" aria-hidden="true" />}
          </span>
          <div>
            <p className="font-semibold text-gray-900">Protection du clic droit</p>
            <p className="text-sm text-gray-500">
              {enabled
                ? 'Activée : le clic droit et le glisser-déposer des images sont bloqués sur le site public.'
                : 'Désactivée : les visiteurs peuvent faire un clic droit sur le site.'}{' '}
              Effet en une minute environ. L’admin n’est jamais concerné.
            </p>
          </div>
        </div>
        <Switch enabled={enabled} />
      </form>
      {state.error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
    </section>
  )
}
