import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

const COPY = {
  fr: { text: 'Pas de compte Google ? Demandez votre devis directement : vous recevrez par e-mail un lien pour suivre votre demande.', cta: 'Demander un devis' },
  en: { text: 'No Google account? Request your quote directly: you will receive a link by email to follow your request.', cta: 'Request a quote' },
  it: { text: 'Non hai un account Google? Chiedi direttamente il tuo preventivo: riceverai via e-mail un link per seguire la richiesta.', cta: 'Chiedi un preventivo' },
}

/** Issue pour les visiteurs sans compte Google : la demande de devis classique, suivie par lien e-mail. */
export function NoGoogleFallback({ locale, className = '' }: { locale: 'fr' | 'en' | 'it'; className?: string }) {
  const text = COPY[locale]
  return (
    <div className={`rounded-2xl border border-dashed border-ink/15 bg-cream-light p-5 ${className}`}>
      <p className="text-sm leading-6 text-ink/70">{text.text}</p>
      <Link href={`/${locale}/contact`} className="btn-ink mt-4 inline-flex !px-5 !py-2.5">
        {text.cta}
        <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
      </Link>
    </div>
  )
}
