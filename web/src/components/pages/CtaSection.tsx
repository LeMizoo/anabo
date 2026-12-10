import Link from 'next/link'
import type { CtaBlock } from '@/lib/types'
import type { Locale } from '@/lib/i18n'
import { brandTextColor, titleCase, titleSizeClass, headingFont } from '@/lib/typography'
import { localizeInternalPath } from '@/lib/localized-path'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { ContactMeButtons } from '@/components/ui/ContactMeButtons'
import { LinkIcon } from '@/components/ui/LinkIcon'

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

        {/* « Contactez-moi » et « Écrivez-moi » d'abord ; en mobile, côte à côte au-dessus du bouton principal */}
        <div className="mx-auto mt-8 flex max-w-md flex-col items-stretch gap-3 sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center sm:justify-center">
          <ContactMeButtons locale={locale} tone={secondary ? 'dark' : 'light'} existingHrefs={[block.buttonLink]} />
          {block.buttonLabel && block.buttonLink && (
            <Link
              href={localizeInternalPath(block.buttonLink, locale)}
              className={`${secondary ? 'btn-ink' : 'btn-accent'} w-full sm:w-auto`}
            >
              <LinkIcon href={block.buttonLink} label={block.buttonLabel} />
              {block.buttonLabel}
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
