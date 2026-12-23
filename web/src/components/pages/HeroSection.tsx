import Image from 'next/image'
import Link from 'next/link'
import { getImageUrl } from '@/lib/sanity'
import { titleCase, heroTitleSize } from '@/lib/typography'
import { localizeInternalPath } from '@/lib/localized-path'
import type { Locale } from '@/lib/i18n'
import type { HeroBlock } from '@/lib/types'
import { ImageFrame, imageContentStyle } from './ImageFrame'
import { ImagePlaceholder } from './ImagePlaceholder'
import { SplitHero } from './SplitHero'
import { ContactMeButtons } from '@/components/ui/ContactMeButtons'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { QuoteRow } from '@/components/ui/QuoteRow'
import type { FromPriceValue } from '@/components/ui/FromPrice'
import { BOOK_PATH, isBookLabel } from '@/lib/book-label'
import { useCopy } from '@/lib/use-copy'

type Props = {
  block: HeroBlock
  locale: Locale
  /** Boutons WhatsApp / Appelez-moi / Écrivez-moi à la place du bouton d'action (page Contact) */
  contactButtons?: boolean
  /** Appelez-moi, Écrivez-moi puis « Demander un devis » (pages À propos et Conseils de voyage) */
  quoteButtons?: boolean
  /** Prix « dès » du circuit de la page, collé au bouton « Réserver mon voyage » */
  price?: FromPriceValue
}


export function HeroSection({ block, locale, contactButtons = false, quoteButtons = false, price }: Props) {
  const copy = useCopy('heroSection')
  const imageUrl = block.backgroundImage
    ? getImageUrl(block.backgroundImage, 1920, 85)
    : null
  const imagePresentation = block.backgroundImage?.presentation || {
    border: 'none' as const,
    radius: 'none' as const,
    shadow: 'none' as const,
  }
  const heightClasses = {
    compact: 'min-h-[400px] md:min-h-[480px]',
    standard: 'min-h-[460px] md:min-h-[580px]',
    tall: 'min-h-[540px] md:min-h-[700px]',
    screen: 'min-h-screen',
  } as const
  const contentAnimationClasses = {
    none: '',
    'fade-in': 'hero-content-fade-in',
    'fade-up': 'hero-content-fade-up',
    'slide-left': 'hero-content-slide-left',
    'slide-right': 'hero-content-slide-right',
  } as const
  const imageMotionClasses = {
    none: '',
    'pan-left': 'hero-image-pan-left',
    'pan-right': 'hero-image-pan-right',
    'pan-up': 'hero-image-pan-up',
    'pan-down': 'hero-image-pan-down',
    'ken-burns': 'hero-image-ken-burns',
  } as const
  const heightClass = heightClasses[block.height || 'standard']
  const imageMotionClass = imageMotionClasses[block.backgroundImageMotion || 'none']
  const contentAnimationClass = contentAnimationClasses[block.contentAnimation || 'fade-up']
  const imageMotionDuration = block.backgroundImageMotionDuration || 20

  const flatPresentation = { ...imagePresentation, radius: 'none' as const, border: 'none' as const, shadow: 'none' as const }
  const media = imageUrl ? (
    <ImageFrame className="absolute inset-0" presentation={flatPresentation}>
      <Image
        src={imageUrl}
        alt={block.backgroundImage?.alt || ''}
        fill
        priority
        sizes="(min-width: 1024px) 50vw, 100vw"
        className={imageMotionClass}
        style={{
          ...imageContentStyle(flatPresentation),
          animationDuration: imageMotionClass ? `${imageMotionDuration}s` : undefined,
          objectPosition: imagePresentation.position || block.backgroundImagePosition || 'center',
          objectFit: 'cover',
        }}
      />
    </ImageFrame>
  ) : (
    <ImagePlaceholder locale={locale} variant="cover" className="absolute inset-0" />
  )

  return (
    <SplitHero
      media={media}
      eyebrow={block.eyebrow}
      title={titleCase(block.title, locale)}
      subtitle={block.subtitle}
      heightClass={heightClass}
      contentAnimationClass={contentAnimationClass}
      titleSizeClass={heroTitleSize(block.titleSize)}
      overlayOpacity={block.overlay === false ? 25 : block.overlayOpacity ?? 45}
    >
        <div className="mt-9 flex flex-wrap gap-3">
          {(() => {
            const cta = block.ctaPrimary?.label && block.ctaPrimary.link ? block.ctaPrimary : block.ctaSecondary?.label && block.ctaSecondary.link ? block.ctaSecondary : null
            // Page Contact : WhatsApp, appel et e-mail à la place du bouton d'action
            if (contactButtons) return <ContactMeButtons locale={locale} tone="hero" withCall />
            // À propos et Conseils de voyage : Appelez-moi et Écrivez-moi côte à côte, puis « Demander un devis »
            if (quoteButtons)
              return (
                <QuoteRow locale={locale} tone="hero">
                  <Link href={localizeInternalPath(BOOK_PATH, locale)} className="btn-accent min-w-0 flex-1 sm:flex-initial">
                    <LinkIcon href="/devis" />
                    {copy.label}
                  </Link>
                </QuoteRow>
              )
            return cta?.label && cta.link && isBookLabel(cta.label) ? (
              // « Réserver mon voyage » : règle d'or, prix estimatif collé au bouton
              <QuoteRow locale={locale} tone="hero" price={price} priceHref={/\/contact/.test(cta.link) ? localizeInternalPath(cta.link, locale) : undefined}>
                <Link href={localizeInternalPath(BOOK_PATH, locale)} className="btn-accent min-w-0 flex-1 sm:flex-initial">
                  <LinkIcon href={cta.link} label={cta.label} />
                  {cta.label}
                </Link>
              </QuoteRow>
            ) : cta?.label && cta.link ? (
              <Link href={localizeInternalPath(cta.link, locale)} className="btn-accent">
                <LinkIcon href={cta.link} label={cta.label} />
                {cta.label}
              </Link>
            ) : (
              <ContactMeButtons locale={locale} tone="hero" only="whatsapp" />
            )
          })()}
        </div>
    </SplitHero>
  )
}
