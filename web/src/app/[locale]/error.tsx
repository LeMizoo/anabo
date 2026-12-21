'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { RefreshCw, Home } from 'lucide-react'
import { useCopy } from '@/lib/use-copy'


/** Page d'erreur du site public (trilingue), avec « Réessayer » et retour à l'accueil. */
export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const params = useParams<{ locale?: string }>()
  const locale = params?.locale && ['fr', 'en', 'it'].includes(params.locale) ? params.locale : 'fr'
  const t = useCopy('errorPage')

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <section className="container-custom flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="eyebrow">ANABO Roadtrip</p>
      <h1 className="mt-3 max-w-xl text-[clamp(1.8rem,4vw,2.6rem)] font-light text-ink">{t.title}</h1>
      <p className="mt-4 max-w-lg text-ink/70">{t.text}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn-accent">
          <RefreshCw aria-hidden="true" className="h-4 w-4" /> {t.retry}
        </button>
        <Link href={`/${locale}`} className="btn-outline">
          <Home aria-hidden="true" className="h-4 w-4" /> {t.home}
        </Link>
      </div>
      {error.digest && <p className="mt-6 text-xs text-ink/50">Réf. {error.digest}</p>}
    </section>
  )
}
