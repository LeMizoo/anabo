'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Compass } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { brandTextColor, subtitleSizeClass, titleCase, titleSizeClass, headingFont } from '@/lib/typography'
import { localizeInternalPath } from '@/lib/localized-path'
import type { Locale } from '@/lib/i18n'
import type { BrandTextColor, ImagePresentation } from '@/lib/types'
import { imageContentStyle, imageFrameStyle } from './ImageFrame'
import { ImagePlaceholder } from './ImagePlaceholder'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { CLASSIC_SLUGS, GROUP_ANCHORS, GROUP_TITLES, slugFromPath, type TourGroup } from '@/lib/tour-groups'
import { SHORT_ESCAPES } from '@/lib/short-escapes'

type Slide = {
  title?: string
  titleFont?: string
  titleWeight?: string
  titleColor?: BrandTextColor
  titleSize?: string
  subtitle?: string
  subtitleFont?: string
  subtitleColor?: BrandTextColor
  subtitleSize?: string
  imagePosition?: string
  imageFit?: 'cover' | 'contain'
  imagePresentation?: ImagePresentation
  alt?: string
  linkLabel?: string
  linkUrl?: string
  imageUrl?: string
  /** Escapade (texte seul, sans photo) ajoutée au groupe Short escapes */
  escape?: { when: string; length: string }
}

type Props = {
  block: {
    title?: string
    titleFont?: string
    titleWeight?: string
    titleColor?: BrandTextColor
    titleSize?: string
    autoplay?: boolean
    interval?: number
    slides?: Slide[]
  }
  locale: Locale
}

/*
 * Groupes du slider de l'accueil (18/12/2026) : mêmes catégories que la page Idées de circuits.
 * Classement automatique d'après le lien de chaque slide (Sanity inchangé) ; les escapades (src/lib/short-escapes.ts)
 * s'ajoutent en cartes texte. Les onglets n'apparaissent que si au moins deux slides mènent à des Classic tours.
 */
const GROUP_COPY = {
  fr: { groups: 'Catégories de circuits', previous: 'Slide précédente', next: 'Slide suivante', all: 'Tout voir', escapeLink: 'Voir les Short escapes' },
  en: { groups: 'Tour categories', previous: 'Previous slide', next: 'Next slide', all: 'See all', escapeLink: 'See the Short escapes' },
  it: { groups: 'Categorie di circuiti', previous: 'Slide precedente', next: 'Slide successiva', all: 'Vedere tutto', escapeLink: 'Vedere le Short escapes' },
}

export function Slider3D({ block, locale }: Props) {
  const t = useTranslations('slider')
  const copy = GROUP_COPY[locale] || GROUP_COPY.fr
  const baseSlides: Slide[] = useMemo(() => block.slides?.length
    ? block.slides
    : Array.from({ length: 3 }, () => ({})), [block.slides])
  const grouped = useMemo(() => {
    const classic = baseSlides.filter((s) => CLASSIC_SLUGS.includes(slugFromPath(s.linkUrl)))
    if (classic.length < 2) return null
    const beyond = baseSlides.filter((s) => !classic.includes(s))
    const escapes: Slide[] = SHORT_ESCAPES.map((e) => ({
      title: e.title[locale],
      subtitle: e.summary[locale],
      linkUrl: `/tour-ideas#${GROUP_ANCHORS.escapes}`,
      linkLabel: copy.escapeLink,
      escape: { when: e.when[locale], length: e.length[locale] },
    }))
    return ({ classic, beyond, escapes } as Record<TourGroup, Slide[]>)
  }, [baseSlides, locale, copy.escapeLink])
  const groupKeys = grouped ? (Object.keys(GROUP_TITLES) as TourGroup[]).filter((g) => grouped[g].length > 0) : []
  const [group, setGroup] = useState<TourGroup>('classic')
  const slides = grouped ? grouped[group] : baseSlides
  const n = slides.length
  const autoplay = block.autoplay ?? true
  const interval = block.interval ?? 5
  const [active, setActive] = useState(0)
  // Défilement en pause au survol, au clavier, onglet du navigateur caché ou animations réduites
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(false)
  const touchX = useRef<number | null>(null)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(mq.matches)
    const onChange = () => setReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (!autoplay || reduced || paused || n < 2) return
    const timer = setInterval(() => { if (!document.hidden) setActive((a) => (a + 1) % n) }, interval * 1000)
    return () => clearInterval(timer)
  }, [autoplay, interval, n, paused, reduced])

  const go = (delta: number) => setActive((a) => (a + delta + n) % n)
  const chooseGroup = (g: TourGroup) => { setGroup(g); setActive(0) }

  return (
    <section className="overflow-hidden">
      <div className="container-custom">
        {block.title && (
          <h2
            className={`mb-8 text-center ${headingFont(block.titleFont, block.title)} ${block.titleWeight || 'font-normal'} ${titleSizeClass(block.titleSize)}`}
            style={{ color: brandTextColor(block.titleColor) }}
          >
            <AccentTitle text={titleCase(block.title, locale)} />
          </h2>
        )}

        {grouped && groupKeys.length > 1 && (
          <div role="tablist" aria-label={copy.groups} className="mx-auto mb-8 flex max-w-full flex-wrap justify-center gap-2">
            {groupKeys.map((g) => (
              <button
                key={g}
                type="button"
                role="tab"
                aria-selected={g === group}
                onClick={() => chooseGroup(g)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${g === group ? 'border-ink bg-ink text-white' : 'border-ink/15 bg-white/70 text-ink/75 hover:border-ink/40 hover:text-ink'}`}
              >
                {GROUP_TITLES[g]}
                <span className={`rounded-full px-1.5 text-xs ${g === group ? 'bg-white/20' : 'bg-ink/10'}`}>{grouped[g].length}</span>
              </button>
            ))}
          </div>
        )}

        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={() => setPaused(false)}
          onTouchStart={(e) => { touchX.current = e.touches[0].clientX }}
          onTouchEnd={(e) => {
            if (touchX.current === null) return
            const dx = e.changedTouches[0].clientX - touchX.current
            touchX.current = null
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
          }}
          onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }}
          className="relative mx-auto h-[300px] max-w-5xl sm:h-[380px] lg:h-[420px]"
          style={{ perspective: '1200px' }}
        >
          {slides.map((s, i) => {
            let offset = i - active
            if (offset > n / 2) offset -= n
            if (offset < -n / 2) offset += n
            const abs = Math.abs(offset)
            const presentationStyle = imageFrameStyle(s.imagePresentation)

            return (
              <div
                key={`${group}-${i}`}
                onClick={() => setActive(i)}
                className="absolute left-1/2 top-0 h-full w-[82%] cursor-pointer overflow-hidden rounded-xl shadow-2xl transition-all duration-700 hover:brightness-105 sm:w-[60%]"
                style={{
                  ...presentationStyle,
                  transform: `translateX(-50%) translateX(${offset * 55}%) translateZ(${-abs * 150}px) rotateY(${-offset * 35}deg) rotateZ(${s.imagePresentation?.rotation || 0}deg)`,
                  opacity: abs > 2 ? 0 : 1 - abs * 0.25,
                  zIndex: 10 - abs,
                  pointerEvents: abs > 2 ? 'none' : 'auto',
                }}
              >
                {s.escape ? (
                  // Escapade : carte texte aux couleurs du site (pas de photo inventée)
                  <div className="absolute inset-0 flex flex-col justify-center bg-gradient-to-br from-[#13302A] via-[#1d4a3f] to-[#13302A] p-6 text-white sm:p-10">
                    <Compass className="h-8 w-8 text-accent-light" aria-hidden="true" />
                    <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-accent-light">{s.escape.when}</p>
                    <h3 className="mt-2 font-caflisch text-2xl leading-tight sm:text-3xl">{s.title}</h3>
                    <p className="mt-1 text-sm text-white/75">{s.escape.length}</p>
                    <p className="mt-3 max-w-xl text-sm leading-6 text-white/85">{s.subtitle}</p>
                    {i === active && s.linkUrl && (
                      <Link href={localizeInternalPath(s.linkUrl, locale)} className="mt-4 inline-flex items-center gap-1.5 self-start text-sm font-semibold underline">
                        <LinkIcon href="/tour-ideas" />
                        {s.linkLabel}
                      </Link>
                    )}
                  </div>
                ) : s.imageUrl ? (
                  // Léger zoom en boucle (décalé d'une carte à l'autre) ; désactivé si le visiteur réduit les animations
                  <div className="animate-kenburns absolute inset-0" style={{ animationDelay: `${(i % 4) * -2.2}s` }}>
                  <Image
                    src={`${s.imageUrl}?w=900&auto=format`}
                    alt={s.alt || s.title || ''}
                    fill
                    className=""
                    sizes="(max-width: 640px) 70vw, 60vw"
                    priority={i === 0}
                    style={{
                      ...imageContentStyle(s.imagePresentation),
                      objectPosition: s.imagePresentation?.position || s.imagePosition || 'center',
                      objectFit: s.imagePresentation?.fit || s.imageFit || 'cover',
                    }}
                  />
                  </div>
                ) : (
                  <ImagePlaceholder locale={locale} />
                )}
                
                {!s.escape && (s.title || s.subtitle) && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-5 text-white">
                    {s.title && (
                      <h3
                        className={`${s.titleColor === 'gold' ? 'font-accent italic font-medium' : `${headingFont(s.titleFont, s.title)} ${s.titleWeight || 'font-normal'}`} ${titleSizeClass(s.titleSize)}`}
                        style={{ color: s.titleColor === 'gold' ? 'var(--accent-light)' : brandTextColor(s.titleColor) }}
                      >
                        {s.title && titleCase(s.title, locale)}
                      </h3>
                    )}
                    {s.subtitle && (
                      <p
                        className={`mt-1 ${s.subtitleColor === 'gold' ? 'font-accent italic' : s.subtitleFont || 'font-sans'} ${subtitleSizeClass(s.subtitleSize)}`}
                        style={{ color: s.subtitleColor === 'gold' ? 'var(--accent-light)' : brandTextColor(s.subtitleColor) }}
                      >
                        {s.subtitle && s.subtitle}
                      </p>
                    )}
                    
                    {/* 👇 Utilisation de la traduction ici 👇 */}
                    {s.linkUrl && i === active && (
                      <Link
                        href={localizeInternalPath(s.linkUrl, locale)}
                        className="mt-3 inline-flex items-center gap-1.5 text-sm underline"
                      >
                        <LinkIcon href={s.linkUrl} label={s.linkLabel} />
                        {s.linkLabel || t('learnMore')}
                      </Link>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div className="mt-8 flex items-center justify-center gap-2">
          {n > 1 && (
            <button type="button" onClick={() => go(-1)} aria-label={copy.previous} className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 bg-white/70 text-ink transition hover:border-ink/40">
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <div className="flex justify-center gap-0.5">
          {slides.map((_, i) => (
            <button
              key={`${group}-dot-${i}`}
              type="button"
              onClick={() => setActive(i)}
              aria-label={t('slide', { number: i + 1 })}
              aria-current={i === active ? 'true' : undefined}
              className="group flex h-6 min-w-6 items-center justify-center"
            >
              {/* Zone tactile de 24 px ; le point actif s'allonge, à la couleur de la saison */}
              <span
                aria-hidden="true"
                className={`block h-2.5 rounded-full transition-all ${i === active ? 'w-6 bg-accent' : 'w-2.5 bg-gray-300 group-hover:bg-gray-400'}`}
              />
            </button>
          ))}
          </div>
          {n > 1 && (
            <button type="button" onClick={() => go(1)} aria-label={copy.next} className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 bg-white/70 text-ink transition hover:border-ink/40">
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {grouped && (
          <p className="mt-4 text-center">
            <Link href={`/${locale}/tour-ideas#${GROUP_ANCHORS[group]}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink underline-offset-4 hover:text-accent hover:underline">
              <LinkIcon href="/tour-ideas" />
              {copy.all} : {GROUP_TITLES[group]}
            </Link>
          </p>
        )}
      </div>
    </section>
  )
}