import Link from 'next/link'
import Image from 'next/image'
import { Star } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { getImageUrl } from '@/lib/sanity'
import { heroTitleSize, titleCase } from '@/lib/typography'
import { localizeInternalPath } from '@/lib/localized-path'
import type { HeroBlock, BlockSettings } from '@/lib/types'
import type { Locale } from '@/lib/i18n'
import { SITE_DESCRIPTION } from '@/lib/site'
import { ImagePlaceholder } from '@/components/pages/ImagePlaceholder'
import { SplitHero } from '@/components/pages/SplitHero'
import { ContactMeButtons } from '@/components/ui/ContactMeButtons'
import { LinkIcon } from '@/components/ui/LinkIcon'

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
      eyebrow={SITE_DESCRIPTION}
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

        <div className="mt-9 flex flex-wrap gap-3">
          {(() => {
            const cta = hero.ctaPrimary?.label && hero.ctaPrimary.link ? hero.ctaPrimary : hero.ctaSecondary?.label && hero.ctaSecondary.link ? hero.ctaSecondary : null
            return cta?.label && cta.link ? (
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
