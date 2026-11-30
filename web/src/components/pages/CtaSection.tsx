import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import type { CtaBlock } from '@/lib/types'
import type { Locale } from '@/lib/i18n'
import { brandTextColor, titleCase, titleSizeClass, headingFont } from '@/lib/typography'
import { localizeInternalPath } from '@/lib/localized-path'
import { AccentTitle } from '@/components/ui/AccentTitle'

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

        {block.buttonLabel && block.buttonLink && (
          <Link
            href={localizeInternalPath(block.buttonLink, locale)}
            className={`mt-8 ${secondary ? 'btn-ink' : 'btn-accent'}`}
          >
            {block.buttonLabel}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </div>
    </section>
  )
}
