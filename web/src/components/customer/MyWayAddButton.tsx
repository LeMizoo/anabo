'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Plus, Check, LoaderCircle } from 'lucide-react'
import { addToGuestCart, readGuestCart } from '@/lib/guest-cart'
import { LinkIcon } from '@/components/ui/LinkIcon'

type Props = {
  circuitSlug: string
  /** Titre affiché dans le panier sans connexion */
  circuitTitle?: string
  locale: 'fr' | 'en' | 'it'
}

const labels = {
  fr: { add: 'Ajouter à My Way', added: 'Ajouté à My Way', loading: 'Ajout…', error: 'Impossible d’ajouter ce circuit.', view: 'Voir mon panier My Way' },
  en: { add: 'Add to My Way', added: 'Added to My Way', loading: 'Adding…', error: 'Could not add this circuit.', view: 'View my My Way basket' },
  it: { add: 'Aggiungi a My Way', added: 'Aggiunto a My Way', loading: 'Aggiunta…', error: 'Impossibile aggiungere questo circuito.', view: 'Vedi il mio carrello My Way' },
}

export function MyWayAddButton({ circuitSlug, circuitTitle, locale }: Props) {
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

      // Sans connexion : le circuit est gardé dans le navigateur (panier My Way de cet appareil).
      if (response.status === 401 && returnAfterLogin) {
        addToGuestCart({ circuitSlug, circuitTitle: circuitTitle || circuitSlug })
        setAdded(true)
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
  }, [circuitSlug, circuitTitle, locale, text.error])

  // Circuit déjà dans le panier sans connexion : le bouton l'indique.
  useEffect(() => {
    if (readGuestCart().some((item) => item.circuitSlug === circuitSlug)) setAdded(true)
  }, [circuitSlug])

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
      {added && (
        <Link href={`/${locale}/my-way`} className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-accent underline-offset-4 hover:underline">
          <LinkIcon href="/my-way" />
          {text.view}
        </Link>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  )
}
