import Image from 'next/image'
import { Star } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { getImageUrl } from '@/lib/sanity'
import { heroTitleSize, titleCase } from '@/lib/typography'
import type { HeroBlock, BlockSettings } from '@/lib/types'
import type { Locale } from '@/lib/i18n'
import { ImagePlaceholder } from '@/components/pages/ImagePlaceholder'
import { SplitHero } from '@/components/pages/SplitHero'
import { HeroActions } from '@/components/pages/HeroActions'

type HomeHeroProps = {
  hero: HeroBlock
  settings?: BlockSettings
  locale: Locale
  /** Badge réglé dans Sanity (Paramètres du site > Accueil – Vonjy) */
  badge?: string
}

export async function HomeHero({ hero, settings, locale, badge }: HomeHeroProps) {
  // 👇 Si le bloc est masqué, on ne l'affiche pas du tout
  if (settings?.hidden) return null

  const t = await getTranslations('home')

  const backgroundImage = hero.backgroundImage?.asset?.url
    ? getImageUrl(hero.backgroundImage.asset.url, 1920, 85)
    : null

  const media = backgroundImage ? (
    <Image
      src={backgroundImage}
      alt={hero.backgroundImage?.alt || ''}
      fill
      priority
      sizes="(min-width: 1024px) 50vw, 100vw"
      className="object-cover"
      style={{ objectPosition: hero.backgroundImagePosition || 'center' }}
    />
  ) : (
    <ImagePlaceholder locale={locale} variant="cover" className="absolute inset-0" />
  )

  return (
    <SplitHero
      id={settings?.anchorId}
      media={media}
      eyebrow={hero.eyebrow || t('heroEyebrow')}
      title={titleCase(hero.title || t('fallbackTitle'), locale)}
      subtitle={hero.subtitle}
      heightClass="min-h-[calc(100svh-4rem)] sm:min-h-[calc(100svh-5rem)]"
      contentAnimationClass="hero-content-fade-up"
      titleSizeClass={heroTitleSize(hero.titleSize)}
      overlayOpacity={hero.overlay === false ? 25 : 45}
    >
      {/* Mise en avant de l’équipe de chauffeurs-guides */}
      <p className="mt-7 inline-flex max-w-full items-center gap-2 rounded-full border border-white/30 bg-black/25 px-4 py-2 text-sm font-medium text-white backdrop-blur-sm lg:border-ink/10 lg:bg-white/70 lg:text-ink lg:backdrop-blur-none">
        <Star className="h-4 w-4 shrink-0 fill-accent text-accent" aria-hidden="true" />
        <span>{badge || t('vonjyBadge')}</span>
      </p>

      <HeroActions locale={locale} />
    </SplitHero>
  )
}
