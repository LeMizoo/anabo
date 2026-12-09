'use client'

import Image from 'next/image'
import { PortableText } from '@portabletext/react'
import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { getImageUrl } from '@/lib/sanity'
import { titleCase } from '@/lib/typography'
import type { Locale } from '@/lib/i18n'
import type { TextMediaBlock } from '@/lib/types'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { Prado4x4Icon } from '@/components/ui/Prado4x4Icon'
import { getPortableTextComponents } from '@/components/pages/TextMediaSection'

import { DAY_TITLE } from '@/lib/circuit-layout'

type Props = {
  id: string
  days: TextMediaBlock[]
  intro?: TextMediaBlock | null
  locale: Locale
  labels: { day: string; eyebrow: string; title: string }
}

/** Programme jour par jour : frise verticale, numéro du jour en grand, carte avec texte et photo. */
export function DayTimeline({ id, days, intro, locale, labels }: Props) {
  const components = getPortableTextComponents(locale)
  const listRef = useRef<HTMLOListElement | null>(null)
  const reduceMotion = useReducedMotion()
  // Progression du défilement dans le programme : la ligne se remplit, le 4x4 avance avec le lecteur.
  const { scrollYProgress } = useScroll({ target: listRef, offset: ['start 65%', 'end 65%'] })
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 })
  const dotTop = useTransform(progress, (value) => `${Math.min(100, Math.max(0, value * 100))}%`)

  return (
    <section id={id} className="scroll-mt-40 bg-cream py-16 md:py-24">
      <div className="container-custom">
        <div className="max-w-3xl">
          <p className="eyebrow">{labels.eyebrow}</p>
          <h2 className="mt-3 text-[clamp(1.9rem,4.4vw,3.4rem)] font-light text-ink">
            <AccentTitle text={intro?.title ? titleCase(intro.title, locale) : labels.title} />
          </h2>
          {Array.isArray(intro?.content) && intro.content.length > 0 && (
            <div className="mt-4 max-w-2xl text-ink/70 [&_p]:leading-7">
              <PortableText value={intro.content as never} components={components} />
            </div>
          )}
        </div>

        <ol ref={listRef} className="relative mt-12 md:mt-16">
          <span aria-hidden="true" className="absolute bottom-6 left-[1.35rem] top-6 w-px bg-ink/15 md:left-[3.25rem]" />
          {!reduceMotion && (
            <span aria-hidden="true" className="pointer-events-none absolute bottom-6 left-[1.35rem] top-6 w-px md:left-[3.25rem]">
              <motion.span className="absolute inset-x-0 top-0 h-full origin-top bg-accent" style={{ scaleY: progress }} />
              <motion.span className="absolute left-1/2 z-20 -translate-x-1/2 -translate-y-1/2" style={{ top: dotTop }}>
                <svg aria-hidden="true" className="h-7 w-11 rounded-full bg-white px-1.5 py-1 text-accent shadow-[0_6px_16px_-6px_rgba(19,48,42,0.5)] ring-1 ring-ink/10" viewBox="0 0 64 40" fill="none">
                  <Prado4x4Icon />
                </svg>
              </motion.span>
            </span>
          )}
          {days.map((day, index) => {
            const match = day.title?.match(DAY_TITLE)
            const number = match ? Number(match[2]) : index + 1
            const heading = match?.[3]?.trim() || day.title || ''
            const imageUrl = day.image ? getImageUrl(day.image, 900, 80) : null
            const anchor = day.settings?.anchorId

            return (
              <motion.li
                key={index}
                id={anchor}
                initial={{ opacity: 0, y: 36 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="relative scroll-mt-40 pb-8 pl-14 last:pb-0 md:grid md:grid-cols-[6.5rem_1fr] md:gap-8 md:pl-0 md:pb-10"
              >
                <div className="absolute left-0 top-1 md:static md:pt-2 md:text-center">
                  <span className="relative z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white shadow-[0_0_0_6px_var(--day-ring)] [--day-ring:#f6f1e9] md:h-auto md:w-auto md:flex-col md:bg-transparent md:text-ink md:shadow-none">
                    <span className="hidden text-[0.65rem] font-semibold uppercase tracking-[0.28em] text-ink/70 md:block">{labels.day}</span>
                    <span className="md:mt-1 md:bg-cream md:px-2 md:font-accent md:text-[2.75rem] md:font-medium md:italic md:leading-none md:text-accent">
                      {String(number).padStart(2, '0')}
                    </span>
                  </span>
                </div>

                <article className="group overflow-hidden rounded-[1.75rem] bg-white ring-1 ring-ink/5 transition-shadow duration-500 hover:shadow-[0_30px_60px_-35px_rgba(19,48,42,0.5)]">
                  <div className={imageUrl ? 'grid lg:grid-cols-[1fr_minmax(0,22rem)]' : ''}>
                    <div className="p-6 md:p-8">
                      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-accent md:hidden">
                        {labels.day} {number}
                      </p>
                      <h3 className="mt-1 text-[clamp(1.3rem,2.4vw,1.75rem)] font-normal leading-tight text-ink md:mt-0">
                        <AccentTitle text={titleCase(heading, locale)} />
                      </h3>
                      {Array.isArray(day.content) && day.content.length > 0 && (
                        <div className="day-body mt-4 text-[0.95rem] leading-7 text-ink/75">
                          <PortableText value={day.content as never} components={components} />
                        </div>
                      )}
                    </div>
                    {imageUrl && (
                      <div className="flex items-center justify-center bg-cream/60 p-3 lg:p-4">
                        {/* Proportions d'origine : la photo n'est jamais recadrée */}
                        <div className="w-full overflow-hidden rounded-2xl">
                          <Image
                            src={imageUrl}
                            alt={day.image?.alt || heading}
                            width={day.image?.asset?.metadata?.dimensions?.width || 1200}
                            height={day.image?.asset?.metadata?.dimensions?.height || 800}
                            sizes="(min-width: 1024px) 22rem, 100vw"
                            className="h-auto max-h-[26rem] w-full object-contain transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              </motion.li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
