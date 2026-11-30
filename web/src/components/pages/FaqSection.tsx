import { PortableText } from '@portabletext/react'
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
        <div className="divide-y divide-gray-200 border-y border-gray-200">
          {items.map((item, index) => (
            <details key={item._key || index} className="group py-3">
              <summary className="cursor-pointer rounded-md pr-8 font-sans text-base font-medium text-gray-900 transition-colors hover:text-[#13302A] group-open:text-[#13302A] md:text-lg dark:text-gray-100 dark:hover:text-[#F79A5C] dark:group-open:text-[#F79A5C]">
                {item.question}
              </summary>
              {item.answer && (
                <div className="prose mt-4 max-w-none text-gray-700 dark:text-gray-300">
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
