'use client'

import { useCallback, useEffect, useState } from 'react'
import { Plus, Check, LoaderCircle } from 'lucide-react'

type Props = {
  circuitSlug: string
  locale: 'fr' | 'en' | 'it'
}

const labels = {
  fr: { add: 'Ajouter à My Way', added: 'Ajouté à My Way', loading: 'Ajout…', error: 'Impossible d’ajouter ce circuit.' },
  en: { add: 'Add to My Way', added: 'Added to My Way', loading: 'Adding…', error: 'Could not add this circuit.' },
  it: { add: 'Aggiungi a My Way', added: 'Aggiunto a My Way', loading: 'Aggiunta…', error: 'Impossibile aggiungere questo circuito.' },
}

export function MyWayAddButton({ circuitSlug, locale }: Props) {
  const [added, setAdded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const text = labels[locale]

  const addCircuit = useCallback(async (returnAfterLogin: boolean) => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/client/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: circuitSlug, locale }),
      })

      if (response.status === 401 && returnAfterLogin) {
        const returnTo = `${window.location.pathname}?addToMyWay=${encodeURIComponent(circuitSlug)}`
        window.location.assign(`/${locale}/compte/connexion?returnTo=${encodeURIComponent(returnTo)}`)
        return
      }

      if (!response.ok) throw new Error('Cart request failed')
      setAdded(true)
    } catch (cause) {
      console.error('[my-way] Could not add circuit:', cause)
      setError(text.error)
    } finally {
      setLoading(false)
    }
  }, [circuitSlug, locale, text.error])

  useEffect(() => {
    const pendingSlug = new URLSearchParams(window.location.search).get('addToMyWay')
    if (pendingSlug !== circuitSlug) return

    void addCircuit(false).then(() => {
      const url = new URL(window.location.href)
      url.searchParams.delete('addToMyWay')
      window.history.replaceState({}, '', url.toString())
    })
  }, [addCircuit, circuitSlug])

  return (
    <div>
      <button
        type="button"
        onClick={() => void addCircuit(true)}
        disabled={loading || added}
        className="inline-flex items-center gap-2 rounded-full border border-[#13302A]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#13302A] shadow-sm transition hover:border-accent hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-default disabled:opacity-70"
      >
        {loading ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> : added ? <Check aria-hidden="true" className="h-4 w-4" /> : <Plus aria-hidden="true" className="h-4 w-4" />}
        {loading ? text.loading : added ? text.added : text.add}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  )
}
