'use client'

import Image from 'next/image'
import { ReadMore } from '@/components/ui/ReadMore'
import Link from 'next/link'
import { PortableText, type PortableTextComponents } from '@portabletext/react'
import { motion } from 'framer-motion'
import { getImageUrl } from '@/lib/sanity'
import { brandTextColor, titleCase, titleSizeClass, headingFont } from '@/lib/typography'
import { localizeInternalPath } from '@/lib/localized-path'
import { QuoteRow } from '@/components/ui/QuoteRow'
import { BOOK_PATH, isBookLabel } from '@/lib/book-label'
import type { Locale } from '@/lib/i18n'
import type { TextMediaBlock } from '@/lib/types'
import { Children, isValidElement, type ReactNode } from 'react'
import { ImageFrame, imageContentStyle } from './ImageFrame'
import { ImagePlaceholder } from './ImagePlaceholder'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { LinkIcon } from '@/components/ui/LinkIcon'

type Props = {
  block: TextMediaBlock
  locale: Locale
  globalHeadingFont?: string
  /** Bouton ajouté quand la section n'en a pas (ex. Conseils de voyage → Idées de circuits) */
  fallbackCta?: { label: string; link: string }
}

function getTextContent(node: ReactNode): string {
  return Children.toArray(node)
    .map((child) => {
      if (typeof child === 'string' || typeof child === 'number') {
        return String(child)
      }

      if (isValidElement<{ children?: ReactNode }>(child)) {
        return getTextContent(child.props.children)
      }

      return ''
    })
    .join('')
}

export function getPortableTextComponents(
  locale: Locale,
  globalHeadingFont?: string,
): PortableTextComponents {
  return {
    list: {
      bullet: ({ children }: { children?: ReactNode }) => (
        <ul className="my-5 space-y-2.5 text-ink/75 dark:text-gray-300">{children}</ul>
      ),
      number: ({ children }: { children?: ReactNode }) => (
        <ol className="my-5 space-y-2.5 text-ink/75 [counter-reset:item] dark:text-gray-300">{children}</ol>
      ),
      checkmarks: ({ children }: { children?: ReactNode }) => (
        <ul className="my-5 space-y-2.5 text-ink/75 dark:text-gray-300">{children}</ul>
      ),
    },
    listItem: {
      bullet: ({ children }: { children?: ReactNode }) => (
        <li className="flex items-start gap-3">
          <span aria-hidden="true" className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
          <span>{children}</span>
        </li>
      ),
      number: ({ children }: { children?: ReactNode }) => (
        <li className="flex items-start gap-3 [counter-increment:item] before:mt-0.5 before:font-accent before:text-sm before:italic before:text-accent before:content-[counter(item,decimal-leading-zero)]">
          <span>{children}</span>
        </li>
      ),
      checkmarks: ({ children }: { children?: ReactNode }) => (
        <li className="flex items-start gap-3">
          <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </span>
          <span>{children}</span>
        </li>
      ),
    },
    block: {
      h2: ({ children }: { children?: ReactNode }) => {
        const text = getTextContent(children)
        const fontClass = headingFont(globalHeadingFont, text)

        return (
          <h3 className={`text-[clamp(1.25rem,3vw,1.75rem)] font-normal text-ink mt-8 mb-4 ${fontClass}`}>
            {children}
          </h3>
        )
      },
      h3: ({ children }: { children?: ReactNode }) => {
        const text = getTextContent(children)
        const fontClass = headingFont(globalHeadingFont, text)

        return (
          <h3 className={`text-[clamp(1.1rem,2.4vw,1.35rem)] font-medium text-ink mt-6 mb-3 ${fontClass}`}>
            {children}
          </h3>
        )
      },
      blockquote: ({ children }: { children?: ReactNode }) => (
        <blockquote className="my-7 border-l-2 border-accent pl-5 font-accent text-xl italic leading-relaxed text-ink/80 dark:text-gray-300">
          {children}
        </blockquote>
      ),
    },
    marks: {
      link: ({ children, value }: { children?: ReactNode; value?: { href?: string; blank?: boolean } }) => {
        const href = typeof value?.href === 'string'
          ? localizeInternalPath(value.href, locale)
          : '#'

        return (
          <a
            href={href}
            target={value?.blank ? '_blank' : undefined}
            rel={value?.blank ? 'noopener noreferrer' : undefined}
            className="text-ink underline decoration-accent/40 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
          >
            {children}
          </a>
        )
      },
    },
  }
}

/** Bouton principal (orange) pour une demande de devis ou de contact ; bouton contour pour les autres liens. */
function ctaClass(link?: string) {
  return /\/contact|wa\.me|mailto:|tel:/.test(link || '') ? 'btn-accent' : 'btn-outline'
}

export function TextMediaSection({ block, locale, globalHeadingFont, fallbackCta }: Props) {
  const cta = block.cta?.label && block.cta.link ? block.cta : fallbackCta ?? null
  const portableTextComponents = getPortableTextComponents(locale, globalHeadingFont)
  const imageUrl = block.image ? getImageUrl(block.image, 1000, 85) : null
  const titleFontClass = headingFont(block.titleFont || globalHeadingFont, block.title)
  const imageWidth = block.imageSize === 'sm' ? '70%' : block.imageSize === 'md' ? '85%' : '100%'

  // Nouvelles positions
  const isImageTop = block.imagePosition === 'top'
  const isImageBottom = block.imagePosition === 'bottom'
  const imageFirst = block.imagePosition === 'left'

  // Rendu pour les positions "haut" et "bas" (colonne unique)
  if (isImageTop || isImageBottom) {
    return (
      <section className="container-custom overflow-hidden">
        <div className="max-w-5xl mx-auto flex flex-col gap-8">

          {isImageTop && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="mx-auto flex w-full justify-center"
            >
              <ImageFrame
                className="relative aspect-[16/9] w-full"
                presentation={block.image?.presentation}
                style={{ maxWidth: imageWidth }}
              >
                {imageUrl ? (
                  <Image
                    src={imageUrl}
                    alt={block.image?.alt || ''}
                    fill
                    sizes="100vw"
                    style={imageContentStyle(block.image?.presentation)}
                  />
                ) : (
                  <ImagePlaceholder locale={locale} />
                )}
              </ImageFrame>
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            {block.title && (
              <h2
                className={`${titleSizeClass(block.titleSize)} ${block.titleWeight || 'font-normal'} text-[#13302A] ${titleFontClass}`}
                style={{ color: brandTextColor(block.titleColor) }}
              >
                <AccentTitle text={titleCase(block.title, locale)} />
              </h2>
            )}
            {block.content && block.content.length > 0 && (
              <ReadMore locale={locale}>
                <div className="prose mt-6 max-w-none text-gray-700 leading-relaxed dark:text-gray-300">
                  <PortableText value={block.content as never} components={portableTextComponents} />
                </div>
              </ReadMore>
            )}
            {cta?.label && cta.link && isBookLabel(cta.label) ? (
              // « Réserver mon voyage » : règle d'or, prix estimatif collé au bouton
              <QuoteRow locale={locale} className="mt-7" priceHref={/\/contact/.test(cta.link) ? localizeInternalPath(cta.link, locale) : undefined}>
                <Link href={localizeInternalPath(BOOK_PATH, locale)} className="btn-accent min-w-0 flex-1 sm:flex-initial">
                  <LinkIcon href={cta.link} label={cta.label} />
                  {cta.label}
                </Link>
              </QuoteRow>
            ) : cta?.label && cta.link ? (
              <Link
                href={localizeInternalPath(cta.link, locale)}
                className={`${ctaClass(cta.link)} mt-7`}
              >
                <LinkIcon href={cta.link} label={cta.label} />
                {cta.label}
              </Link>
            ) : null}
          </motion.div>

          {isImageBottom && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="mx-auto flex w-full justify-center"
            >
              <ImageFrame
                className="relative aspect-[16/9] w-full"
                presentation={block.image?.presentation}
                style={{ maxWidth: imageWidth }}
              >
                {imageUrl ? (
                  <Image
                    src={imageUrl}
                    alt={block.image?.alt || ''}
                    fill
                    sizes="100vw"
                    style={imageContentStyle(block.image?.presentation)}
                  />
                ) : (
                  <ImagePlaceholder locale={locale} />
                )}
              </ImageFrame>
            </motion.div>
          )}
        </div>
      </section>
    )
  }

  // Rendu pour les positions "gauche" et "droite" (2 colonnes classiques)
  return (
    <section className="container-custom overflow-hidden">
      <div className="grid items-center gap-10 md:grid-cols-2 md:gap-16">

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className={imageFirst ? 'md:order-2' : 'md:order-1'}
        >
          {block.title && (
            <h2
              className={`${titleSizeClass(block.titleSize)} ${block.titleWeight || 'font-normal'} text-[#13302A] ${titleFontClass}`}
              style={{ color: brandTextColor(block.titleColor) }}
            >
              <AccentTitle text={titleCase(block.title, locale)} />
            </h2>
          )}
          {block.content && block.content.length > 0 && (
            <ReadMore locale={locale}>
              <div className="prose mt-6 max-w-none text-gray-700 leading-relaxed dark:text-gray-300">
                <PortableText value={block.content as never} onMissingComponent={false} components={portableTextComponents} />
              </div>
            </ReadMore>
          )}
          {cta?.label && cta.link && (
            <Link
              href={localizeInternalPath(cta.link, locale)}
              className={`${ctaClass(cta.link)} mt-7`}
            >
              <LinkIcon href={cta.link} label={cta.label} />
              {cta.label}
            </Link>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: imageFirst ? -40 : 40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7, ease: "easeOut", delay: 0.2 }}
          className={imageFirst ? 'md:order-1' : 'md:order-2'}
        >
          <div className="relative mx-auto w-full" style={{ maxWidth: imageWidth }}>
          {/* Cadre décalé, discret, derrière la photo */}
          <span aria-hidden="true" className={`pointer-events-none absolute -bottom-4 h-full w-full rounded-[2rem] border border-accent/30 ${imageFirst ? '-left-4' : '-right-4'}`} />
          <ImageFrame
            className="relative mx-auto aspect-[4/3] w-full"
            presentation={block.image?.presentation}
          >
            {imageUrl ? (
              <Image
                src={imageUrl}
                alt={block.image?.alt || ''}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="transition-transform duration-700 hover:scale-105"
                style={imageContentStyle(block.image?.presentation)}
              />
            ) : (
              <ImagePlaceholder locale={locale} />
            )}
          </ImageFrame>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
