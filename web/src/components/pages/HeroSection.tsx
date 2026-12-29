import Image from 'next/image'
import { getImageUrl } from '@/lib/sanity'
import { titleCase, heroTitleSize } from '@/lib/typography'
import type { Locale } from '@/lib/i18n'
import type { HeroBlock } from '@/lib/types'
import { ImageFrame, imageContentStyle } from './ImageFrame'
import { ImagePlaceholder } from './ImagePlaceholder'
import { SplitHero } from './SplitHero'
import { HeroActions } from './HeroActions'

type Props = {
  block: HeroBlock
  locale: Locale
  /** Circuit de la page, déjà choisi par le bouton « Estimated price » */
  circuitSlug?: string
}


export function HeroSection({ block, locale, circuitSlug }: Props) {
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
      <HeroActions locale={locale} circuitSlug={circuitSlug} />
    </SplitHero>
  )
}
