import Link from 'next/link'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { QuoteRow } from '@/components/ui/QuoteRow'
import { useCopy } from '@/lib/use-copy'
import { BOOK_PATH } from '@/lib/book-label'


/** Issue pour les visiteurs sans compte Google : la demande de devis classique, suivie par lien e-mail. */
export function NoGoogleFallback({
  locale,
  className = '',
  secondary,
}: {
  locale: 'fr' | 'en' | 'it'
  className?: string
  /** Second bouton affiché à côté de « Demander un devis » (ex. Découvrir les circuits) */
  secondary?: { href: string; label: string }
}) {
  const text = useCopy('noGoogle')
  return (
    <div className={`rounded-2xl border border-dashed border-ink/15 bg-cream-light p-5 ${className}`}>
      <p className="text-sm leading-6 text-ink/70">{text.text}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <QuoteRow locale={locale} size="sm">
          <Link href={`/${locale}${BOOK_PATH}`} className="btn-ink min-w-0 flex-1 !px-5 !py-2.5 sm:flex-initial">
            <LinkIcon href={BOOK_PATH} />
            {text.cta}
          </Link>
        </QuoteRow>
        {secondary && (
          <Link href={`/${locale}${secondary.href}`} className="btn-outline !px-5 !py-2.5">
            <LinkIcon href={secondary.href} />
            {secondary.label}
          </Link>
        )}
      </div>
    </div>
  )
}
