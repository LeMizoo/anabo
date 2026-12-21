import type { Locale } from '@/lib/i18n'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { copyGroup, type Copy } from '@/lib/copy'
import { useCopy } from '@/lib/use-copy'

type VideoVariant = 'valahara' | 'rn7'


/** Titre de la vidéo pour la barre « Sur cette page » (textes : Textes du site > featuredVideo). */
export function featuredVideoNavLabel(variant: VideoVariant, copy: Copy) {
  return copyGroup(copy, variant).title
}

export function FeaturedVideoSection({
  id,
  variant,
}: {
  id: string
  locale: Locale
  variant: VideoVariant
}) {
  const content = copyGroup(useCopy('featuredVideo'), variant)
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
