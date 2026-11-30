import { brandTextColor, subtitleSizeClass, titleCase, titleSizeClass, headingFont } from '@/lib/typography'
import type { HeadingBlock } from '@/lib/types'
import type { Locale } from '@/lib/i18n'
import { AccentTitle } from '@/components/ui/AccentTitle'

type Props = {
  block: HeadingBlock
  locale: Locale
}

const ALIGNMENT_CLASSES = {
  left: 'text-left items-start',
  center: 'text-center items-center',
  right: 'text-right items-end',
} as const

export function HeadingSection({ block, locale }: Props) {
  if (!block.title && !block.subtitle) return null

  const alignment = ALIGNMENT_CLASSES[block.alignment || 'center']

  return (
    <section className="container-custom">
      <div className={`mx-auto flex max-w-6xl flex-col ${alignment}`}>
        {block.title && (
          <h2
            className={`${headingFont(block.titleFont, block.title)} ${block.titleWeight || 'font-normal'} ${titleSizeClass(block.titleSize)}`}
            style={{ color: brandTextColor(block.titleColor) }}
          >
            <AccentTitle text={titleCase(block.title, locale)} />
          </h2>
        )}
        {block.subtitle && (
          <p
            className={`mt-3 whitespace-pre-line ${block.subtitleFont || 'font-sans'} ${block.subtitleWeight || 'font-normal'} ${subtitleSizeClass(block.subtitleSize)}`}
            style={{ color: brandTextColor(block.subtitleColor) }}
          >
            {block.subtitle}
          </p>
        )}
      </div>
    </section>
  )
}
