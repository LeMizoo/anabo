'use client'

import { motion } from 'framer-motion'
import type { Locale } from '@/lib/i18n'
import { brandTextColor, subtitleSizeClass, titleCase, titleSizeClass, headingFont } from '@/lib/typography'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { gridColumns } from '@/lib/columns'

type Props = {
  block: {
    settings?: { columns?: string }
    title?: string
    titleFont?: string
    titleColor?: 'navy' | 'gold' | 'charcoal' | 'white'
    titleSize?: string
    titleWeight?: string
    subtitle?: string
    subtitleFont?: string
    subtitleColor?: 'navy' | 'gold' | 'charcoal' | 'white'
    subtitleSize?: string
    sections?: {
      _key: string
      title: string
      items?: {
        _key: string
        label: string
        text: string
      }[]
    }[]
  }
  locale: Locale
  globalHeadingFont?: string
  globalHeadingWeight?: string
}

export function CommitmentsSection({ block, locale, globalHeadingFont, globalHeadingWeight }: Props) {
  // 👇 Logique de priorité : local > global > défaut 👇
  const titleFont = headingFont(block.titleFont || globalHeadingFont, block.title)
  const titleWeight = block.titleWeight || globalHeadingWeight || 'font-normal'
  const subtitleFont = headingFont(block.subtitleFont, block.subtitle, { fallback: 'font-script', long: 'font-sans' })

  return (
    <section>
      <div className="container-custom mx-auto">
        <div className="mx-auto max-w-3xl text-center">
          {block.subtitle && (
            <span
              className={`${subtitleFont} ${subtitleSizeClass(block.subtitleSize)} eyebrow mb-3 block`}
              style={{ color: brandTextColor(block.subtitleColor) }}
            >
              {block.subtitle}
            </span>
          )}
          {block.title && (
            <h2
              className={`${titleFont} ${titleWeight} ${titleSizeClass(block.titleSize)} mb-12 text-ink dark:text-white`}
              style={{ color: brandTextColor(block.titleColor) }}
            >
              <AccentTitle text={titleCase(block.title, locale)} />
            </h2>
          )}
        </div>

        {/* Une carte par engagement, numérotée, à la manière des cartes de la charte */}
        <div className={`grid gap-6 ${gridColumns(block.settings?.columns, 'md:grid-cols-2 xl:grid-cols-3')}`}>
          {block.sections?.map((section, index) => (
            <motion.article
              key={section._key}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: Math.min(index, 6) * 0.08 }}
              className="flex flex-col rounded-[2rem] border border-ink/10 bg-white p-7 shadow-[0_24px_50px_-36px_rgba(19,48,42,0.5)] transition-transform duration-300 hover:-translate-y-1 dark:border-gray-700 dark:bg-gray-900"
            >
              <span aria-hidden="true" className="font-accent text-3xl italic text-accent">{String(index + 1).padStart(2, '0')}</span>
              <h3 className="mt-3 text-[clamp(1.2rem,2vw,1.5rem)] font-normal text-ink dark:text-white">
                {titleCase(section.title, locale)}
              </h3>
              <ul className="mt-5 space-y-4 border-t border-ink/10 pt-5">
                {section.items?.map((item) => (
                  <li key={item._key} className="text-sm leading-6 text-ink/70 dark:text-gray-400">
                    <span className="mb-0.5 flex items-center gap-2 font-semibold text-ink dark:text-gray-200">
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent" />
                      {item.label}
                    </span>
                    {item.text}
                  </li>
                ))}
              </ul>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  )
}
