import type { Locale } from '@/lib/i18n'
import { AccentTitle } from '@/components/ui/AccentTitle'

type VideoVariant = 'valahara' | 'rn7'

const videoContent: Record<
  VideoVariant,
  Record<Locale, { eyebrow: string; title: string; description: string; fallback: string }>
> = {
  valahara: {
    fr: {
      eyebrow: 'À découvrir',
      title: 'Valahara en vidéo',
      description: 'Découvrez Valahara à travers cette vidéo.',
      fallback: 'Votre navigateur ne prend pas en charge la lecture vidéo.',
    },
    en: {
      eyebrow: 'Discover',
      title: 'Valahara on video',
      description: 'Discover Valahara in this video.',
      fallback: 'Your browser does not support video playback.',
    },
    it: {
      eyebrow: 'Da scoprire',
      title: 'Valahara in video',
      description: 'Scoprite Valahara attraverso questo video.',
      fallback: 'Il browser non supporta la riproduzione video.',
    },
  },
  rn7: {
    fr: {
      eyebrow: 'Sur la route',
      title: 'Le Sud et la RN7 en vidéo',
      description: 'Un aperçu en images du voyage sur la RN7.',
      fallback: 'Votre navigateur ne prend pas en charge la lecture vidéo.',
    },
    en: {
      eyebrow: 'On the road',
      title: 'The South and RN7 on video',
      description: 'A glimpse of the journey along the RN7.',
      fallback: 'Your browser does not support video playback.',
    },
    it: {
      eyebrow: 'In viaggio',
      title: 'Il sud e la RN7 in video',
      description: 'Uno scorcio del viaggio lungo la RN7.',
      fallback: 'Il browser non supporta la riproduzione video.',
    },
  },
}

export function featuredVideoNavLabel(variant: VideoVariant, locale: Locale) {
  return videoContent[variant][locale].title
}

export function FeaturedVideoSection({
  id,
  locale,
  variant,
}: {
  id: string
  locale: Locale
  variant: VideoVariant
}) {
  const content = videoContent[variant][locale]
  const videoName = variant === 'rn7' ? 'rn7.mp4' : 'valahara.mp4'

  return (
    <section id={id} className="container-custom mx-auto py-12 md:py-16" aria-labelledby={`${id}-title`}>
      <div className="mb-7 max-w-3xl">
        <p className="eyebrow">{content.eyebrow}</p>
        <h2 id={`${id}-title`} className="mt-3 text-[clamp(1.9rem,4.4vw,3.4rem)] font-light text-ink">
          <AccentTitle text={content.title} />
        </h2>
        <p className="mt-3 leading-7 text-ink/70">{content.description}</p>
      </div>
      <div className="overflow-hidden rounded-[1.75rem] bg-ink shadow-[0_30px_60px_-35px_rgba(19,48,42,0.5)] ring-1 ring-ink/10">
        <video
          controls
          playsInline
          preload="metadata"
          aria-label={content.title}
          className="max-h-[75vh] w-full object-contain"
        >
          <source src={`/videos/${videoName}`} type="video/mp4" />
          {content.fallback}
        </video>
      </div>
    </section>
  )
}
