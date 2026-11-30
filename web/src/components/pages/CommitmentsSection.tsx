'use client'

import { motion } from 'framer-motion'
import type { Locale } from '@/lib/i18n'
import { brandTextColor, subtitleSizeClass, titleCase, titleSizeClass, headingFont } from '@/lib/typography'
import { AccentTitle } from '@/components/ui/AccentTitle'

type Props = {
  block: {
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
    <section className="bg-white dark:bg-gray-900">
      <div className="container-custom mx-auto max-w-4xl px-4">
        {block.subtitle && (
          <span
            className={`${subtitleFont} ${subtitleSizeClass(block.subtitleSize)} text-[#D2540F] block mb-2`}
            style={{ color: brandTextColor(block.subtitleColor) }}
          >
            {block.subtitle}
          </span>
        )}
        {block.title && (
          <h2
            className={`${titleFont} ${titleWeight} ${titleSizeClass(block.titleSize)} text-[#13302A] dark:text-white mb-10 border-b-2 border-[#13302A] dark:border-gray-600 pb-2 inline-block`}
            style={{ color: brandTextColor(block.titleColor) }}
          >
            <AccentTitle text={titleCase(block.title, locale)} />
          </h2>
        )}

        <div className="space-y-8">
          {block.sections?.map((section, index) => (
            <motion.div
              key={section._key}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: Math.min(index, 6) * 0.08 }}
            >
              <h3 className={`text-[clamp(1rem,2vw,1.25rem)] text-[#13302A] dark:text-white flex items-center gap-2 mb-4 ${titleFont} ${titleWeight}`}>
                <span className="text-[#D2540F]">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                </span>
                {titleCase(section.title, locale)}
              </h3>
              <ul className="space-y-2 pl-8">
                {section.items?.map((item) => (
                  <li key={item._key} className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed list-disc marker:text-[#D2540F]">
                    <strong className="text-gray-900 dark:text-gray-200">{item.label} :</strong> {item.text}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}