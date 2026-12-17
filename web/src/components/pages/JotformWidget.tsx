
'use client'

import { useEffect, useRef, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { MessageSquareQuote } from 'lucide-react'
import { allowCategory, useConsent } from '@/lib/consent'
import { brandTextColor, titleCase, titleSizeClass } from '@/lib/typography'
import type { BrandTextColor } from '@/lib/types'
import { AccentTitle } from '@/components/ui/AccentTitle'

const JOTFORM_WIDGET_ID =
  '01a1ca2cc4b070008c5f6a0c0746e3ba68b6'

const JOTFORM_CONTAINER_ID =
  `JFWebsiteWidget-${JOTFORM_WIDGET_ID}`

const JOTFORM_SCRIPT_SRC =
  `https://www.jotform.com/website-widgets/embed/${JOTFORM_WIDGET_ID}`

const TEXTS: Record<
  string,
  { title: string; loading: string; blocked: string; link: string }
> = {
  fr: {
    title: 'Ils nous font confiance',
    loading: 'Chargement des avis Tripadvisor…',
    blocked: 'Les avis Tripadvisor n’ont pas pu s’afficher : le bloqueur de contenu de votre navigateur (Orion, Brave, Safari avec un bloqueur…) empêche peut-être leur chargement. Autorisez ce site dans votre bloqueur, puis rechargez la page.',
    link: 'Voir nos avis sur Tripadvisor',
  },
  en: {
    title: 'They trust us',
    loading: 'Loading Tripadvisor reviews…',
    blocked: 'The Tripadvisor reviews could not be displayed: your browser’s content blocker (Orion, Brave, Safari with a blocker…) may be preventing them from loading. Allow this site in your blocker, then reload the page.',
    link: 'See our reviews on Tripadvisor',
  },
  it: {
    title: 'Si fidano di noi',
    loading: 'Caricamento delle recensioni Tripadvisor…',
    blocked: 'Le recensioni Tripadvisor non hanno potuto essere visualizzate: il blocco contenuti del vostro browser (Orion, Brave, Safari con un blocco…) potrebbe impedirne il caricamento. Autorizzate questo sito nel blocco contenuti, poi ricaricate la pagina.',
    link: 'Vedi le nostre recensioni su Tripadvisor',
  },
}

// Page Tripadvisor (facultative) : lien de secours quand le widget ne peut pas s'afficher
const TRIPADVISOR_URL = process.env.NEXT_PUBLIC_TRIPADVISOR_URL || ''

type Props = {
  title?: string
  titleFont?: string
  titleWeight?: string
  titleColor?: BrandTextColor
  titleSize?: string
}

export function JotformWidget({
  title,
  titleFont,
  titleWeight,
  titleColor,
  titleSize,
}: Props = {}) {
  const locale = useLocale()
  const t = TEXTS[locale] ?? TEXTS.fr

  const containerRef = useRef<HTMLDivElement>(null)

  const c = useTranslations('consent')
  const { ready, consent } = useConsent()
  const hasConsent = Boolean(consent?.reviews)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!hasConsent || !containerRef.current) return

    const container = containerRef.current
    const widgetContainer = container.querySelector(
      `#${JOTFORM_CONTAINER_ID}`,
    )

    if (!widgetContainer) return

    setLoaded(false)
    setFailed(false)

    const script = document.createElement('script')
    script.src = JOTFORM_SCRIPT_SRC
    script.defer = true

    const timeout = window.setTimeout(() => {
      setFailed(true)
    }, 15000)

    // Widget chargé mais resté vide ou masqué (bloqueur de contenu : Orion, Brave…) : message de secours
    let emptyCheck: number | undefined
    script.onload = () => {
      window.clearTimeout(timeout)
      setLoaded(true)
      emptyCheck = window.setTimeout(() => {
        const box = widgetContainer.getBoundingClientRect()
        if (!widgetContainer.childElementCount || box.height < 40) setFailed(true)
      }, 8000)
    }

    script.onerror = () => {
      window.clearTimeout(timeout)
      setFailed(true)
    }

    container.appendChild(script)

    return () => {
      window.clearTimeout(timeout)
      window.clearTimeout(emptyCheck)
      script.remove()
      widgetContainer.innerHTML = ''
    }
  }, [hasConsent])

  // Avant la lecture du choix (premier affichage) : rien, pour éviter un clignotement.
  // Sans choix encore fait, la section reste visible avec le bouton « Afficher les avis ».
  if (!ready) return null

  const heading = (
        <h2
          className={`mb-12 text-center text-[#13302A] ${
            titleFont || 'font-caflisch'
          } ${titleWeight || 'font-normal'} ${titleSizeClass(titleSize)}`}
          style={{ color: brandTextColor(titleColor) }}
        >
          <AccentTitle text={titleCase(title || t.title, locale)} />
        </h2>
  )

  if (!hasConsent) {
    return (
      <section className="bg-white">
        <div className="container-custom mx-auto max-w-6xl px-4">
          {heading}
          <div className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-3xl border border-ink/10 bg-cream-light px-6 py-8 text-center">
            <MessageSquareQuote className="h-7 w-7 text-accent" aria-hidden="true" />
            <p className="text-sm text-ink/70">{c('reviewsBlocked')}</p>
            <button
              type="button"
              onClick={() => allowCategory('reviews')}
              className="btn-accent"
            >
              {c('showReviews')}
            </button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="bg-white">
      <div className="container-custom mx-auto max-w-6xl px-4">
        {heading}

        <div
          ref={containerRef}
          className="min-h-[200px]"
        >
          <div id={JOTFORM_CONTAINER_ID} />

          {!loaded && !failed && (
            <p className="text-center text-ink/70">
              {t.loading}
            </p>
          )}

          {failed && (
            <div className="mx-auto flex max-w-xl flex-col items-center gap-3 text-center">
              <p className="text-sm text-ink/70">{t.blocked}</p>
              {TRIPADVISOR_URL && (
                <a href={TRIPADVISOR_URL} target="_blank" rel="noopener noreferrer" className="btn-accent">
                  {t.link}
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
