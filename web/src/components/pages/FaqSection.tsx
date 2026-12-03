import { PortableText } from '@portabletext/react'
import { Plus } from 'lucide-react'
import { brandTextColor, titleCase, titleSizeClass, headingFont } from '@/lib/typography'
import type { FaqBlock } from '@/lib/types'
import type { Locale } from '@/lib/i18n'
import { AccentTitle } from '@/components/ui/AccentTitle'

type Props = {
  block: FaqBlock
  locale: Locale
}

export function FaqSection({ block, locale }: Props) {
  const items = block.items?.filter((item) => item.question) ?? []

  if (items.length === 0) return null

  return (
    <section className="container-custom">
      <div className="mx-auto max-w-4xl">
        {block.title && (
          <h2
            className={`mb-6 text-[#13302A] ${headingFont(block.titleFont, block.title)} ${block.titleWeight || 'font-normal'} ${titleSizeClass(block.titleSize)}`}
            style={{ color: brandTextColor(block.titleColor) }}
          >
            <AccentTitle text={titleCase(block.title, locale)} />
          </h2>
        )}
        <div className="space-y-3">
          {items.map((item, index) => (
            <details
              key={item._key || index}
              className="group rounded-2xl border border-ink/10 bg-white transition-colors open:border-ink/20 open:shadow-[0_18px_40px_-28px_rgba(19,48,42,0.5)] dark:border-gray-700 dark:bg-gray-900"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-base font-medium text-ink marker:hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-accent md:px-6 md:text-lg dark:text-gray-100 [&::-webkit-details-marker]:hidden">
                <span className="flex items-baseline gap-3">
                  <span aria-hidden="true" className="font-accent text-sm italic text-accent">{String(index + 1).padStart(2, '0')}</span>
                  {item.question}
                </span>
                <span aria-hidden="true" className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-ink/15 text-ink transition-all duration-300 group-open:rotate-45 group-open:border-accent group-open:bg-accent group-open:text-white">
                  <Plus className="h-4 w-4" />
                </span>
              </summary>
              {item.answer && (
                <div className="prose max-w-none px-5 pb-5 pl-12 text-ink/75 md:px-6 md:pl-14 dark:text-gray-300">
                  <PortableText value={item.answer as never} />
                </div>
              )}
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
