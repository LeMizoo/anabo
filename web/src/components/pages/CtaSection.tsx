import Link from 'next/link'
import type { CtaBlock } from '@/lib/types'
import type { Locale } from '@/lib/i18n'
import { brandTextColor, titleCase, titleSizeClass, headingFont } from '@/lib/typography'
import { localizeInternalPath } from '@/lib/localized-path'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { ContactMeButtons } from '@/components/ui/ContactMeButtons'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { BOOK_PATH, isBookLabel } from '@/lib/book-label'
import { QuoteRow } from '@/components/ui/QuoteRow'

type Props = {
  block: CtaBlock
  locale: Locale
}

export function CtaSection({ block, locale }: Props) {
  const secondary = block.variant === 'secondary'

  return (
    <section className="container-custom">
      <div
        className={`relative overflow-hidden rounded-[2rem] px-6 py-14 text-center md:px-12 md:py-16 ${
          secondary
            ? 'border border-[#13302A] bg-white'
            : 'bg-[#13302A]'
        }`}
      >
        {block.title && (
          <h2
            className={`${titleSizeClass(block.titleSize)} ${headingFont(block.titleFont, block.title)} ${block.titleWeight || 'font-normal'} ${
              secondary ? 'text-[#13302A]' : 'text-white'
            }`}
            style={{ color: brandTextColor(block.titleColor) }}
          >
            <AccentTitle text={titleCase(block.title, locale)} light={!secondary} />
          </h2>
        )}

        {block.description && (
          <p
            className={`mx-auto mt-4 max-w-2xl ${
              secondary ? 'text-gray-600' : 'text-white/85'
            }`}
          >
            {block.description}
          </p>
        )}

        {/* Règle d'or : Appelez-moi et Écrivez-moi juste avant le bouton principal, sur une seule ligne */}
        <div className="mx-auto mt-8 flex max-w-md justify-center sm:max-w-none">
          {block.buttonLabel && block.buttonLink ? (
            <QuoteRow
              locale={locale}
              tone={secondary ? 'dark' : 'light'}
              size={secondary ? 'md' : 'lg'}
              priceHref={isBookLabel(block.buttonLabel) && /\/contact/.test(block.buttonLink) ? localizeInternalPath(block.buttonLink, locale) : undefined}
            >
              <Link
                // « Réserver mon voyage » mène toujours à Sur mesure ; la case prix ouvre la demande de devis
                href={localizeInternalPath(isBookLabel(block.buttonLabel) ? BOOK_PATH : block.buttonLink, locale)}
                className={`${secondary ? 'btn-ink' : 'btn-accent'} min-w-0 flex-1 sm:flex-initial`}
              >
                <LinkIcon href={block.buttonLink} label={block.buttonLabel} />
                {block.buttonLabel}
              </Link>
            </QuoteRow>
          ) : (
            <ContactMeButtons locale={locale} tone={secondary ? 'dark' : 'light'} />
          )}
        </div>
      </div>
    </section>
  )
}
