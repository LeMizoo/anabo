'use client'

import { motion } from 'framer-motion'
import type { Locale } from '@/lib/i18n'
import { brandTextColor, titleCase, titleSizeClass, headingFont } from '@/lib/typography'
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
    content?: string
    features?: { _key: string; title: string; description: string; icon?: string }[]
  }
  locale: Locale
  globalHeadingFont?: string
  globalHeadingWeight?: string
}

export function Features({ block, locale, globalHeadingFont, globalHeadingWeight }: Props) {
  const features = block.features ?? []
  if (features.length === 0 && !block.title) return null

  // 👇 Logique de priorité : local > global > défaut 👇
  const titleFont = headingFont(block.titleFont || globalHeadingFont, block.title)
  const titleWeight = block.titleWeight || globalHeadingWeight || 'font-normal'

  // 4 cartes (ou 8) : 4 colonnes sur ordinateur, sinon la dernière reste seule sur sa ligne. Le choix fait dans Sanity passe avant.
  const fourColumns = features.length > 0 && features.length % 4 === 0
  const autoColumns = fourColumns ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-2 lg:grid-cols-3'

  return (
    <section className="overflow-hidden bg-[#F6F1E9] dark:bg-gray-800">
      <div className="container-custom mx-auto max-w-6xl px-4">
        {block.title && (
          <h2
            className={`text-center text-[#13302A] dark:text-white ${titleFont} ${titleWeight} ${titleSizeClass(block.titleSize)}`}
            style={{ color: brandTextColor(block.titleColor) }}
          >
            <AccentTitle text={titleCase(block.title, locale)} />
          </h2>
        )}
        {block.content && (
          <p className="mx-auto mt-4 max-w-3xl text-center text-ink/70 dark:text-gray-300">
            {block.content}
          </p>
        )}
        <div className={`mt-8 grid gap-4 ${gridColumns(block.settings?.columns, autoColumns)}`}>
          {features.map((f, i) => (
            <motion.div
              key={f._key}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: Math.min(i, 6) * 0.08 }}
              className={`group rounded-[2rem] bg-white ${fourColumns ? 'p-7 lg:p-5 xl:p-6' : 'p-7'} shadow-[0_24px_50px_-36px_rgba(19,48,42,0.5)] ring-1 ring-ink/10 transition-all duration-300 hover:-translate-y-1 hover:ring-accent/40 dark:bg-gray-900`}
            >
              <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-accent text-sm font-semibold text-white transition-transform duration-300 group-hover:scale-110">
                {i + 1}
              </span>
              <h3 className={`text-[clamp(1rem,2vw,1.25rem)] text-[#13302A] dark:text-white ${titleFont} ${titleWeight}`}>
                {titleCase(f.title, locale)}
              </h3>
              <p className="mt-2 text-sm leading-6 text-ink/70 dark:text-gray-400">
                {f.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}