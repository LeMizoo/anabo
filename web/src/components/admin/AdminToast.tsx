'use client'

import { useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, X } from 'lucide-react'

const COOKIE = 'admin-flash'

function readFlash(): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${COOKIE}=([^;]*)`))
  if (!match) return null
  document.cookie = `${COOKIE}=; Max-Age=0; path=/`
  try {
    return decodeURIComponent(decodeURIComponent(match[1]))
  } catch {
    return null
  }
}

/**
 * Message de confirmation en bas de l'écran après une action de l'Admin (posé par flash() côté serveur).
 * Vérifie le cookie régulièrement : la page peut ne pas changer d'adresse après l'action.
 * Garde aussi la saisie d'un formulaire refusé : React le vide à la fin de l'envoi, même quand une valeur est refusée.
 */
export function AdminToast() {
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    let refused = false
    const check = () => {
      const next = readFlash()
      if (next) {
        refused = next.startsWith('!')
        setMessage(next)
      }
    }
    const onSubmit = () => {
      refused = false
    }
    // Refus annoncé en bas de l'écran ou dans le formulaire lui-même : on corrige la valeur, sans tout retaper
    const onReset = (event: Event) => {
      check()
      if (refused || (event.target as HTMLElement).querySelector('[role="alert"]')) event.preventDefault()
    }
    check()
    const timer = window.setInterval(check, 300)
    document.addEventListener('submit', onSubmit, true)
    document.addEventListener('reset', onReset, true)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('submit', onSubmit, true)
      document.removeEventListener('reset', onReset, true)
    }
  }, [])

  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(null), message.startsWith('!') ? 10000 : 4500)
    return () => window.clearTimeout(timer)
  }, [message])

  if (!message) return null
  const warning = message.startsWith('!')
  return (
    <div role="status" aria-live="polite" className="fixed inset-x-0 bottom-5 z-[90] flex justify-center px-4 print:hidden">
      <div className="admin-toast flex max-w-md items-center gap-3 rounded-xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-2xl ring-1 ring-white/10">
        {warning ? <AlertCircle className="h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" /> : <CheckCircle2 className="h-5 w-5 shrink-0 text-green-400" aria-hidden="true" />}
        <span className="flex-1">{warning ? message.slice(1) : message}</span>
        <button type="button" onClick={() => setMessage(null)} aria-label="Fermer" className="rounded p-1 text-white/60 hover:bg-white/10 hover:text-white">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <style>{`
        @keyframes admin-toast-in { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: none } }
        .admin-toast { animation: admin-toast-in .25s ease-out }
        @media (prefers-reduced-motion: reduce) { .admin-toast { animation: none } }
      `}</style>
    </div>
  )
}
