import { AccentTitle } from '@/components/ui/AccentTitle'
import type { Locale } from '@/lib/i18n'
import type { VideoBlock } from '@/lib/types'
import { useCopy } from '@/lib/use-copy'

type Props = {
  block: VideoBlock
  locale: Locale
}

export function VideoBlockSection({ block }: Props) {
  const videoLabel = useCopy('videoBlock').label
  const videoUrl = block.video?.asset?.url
  if (!videoUrl) return null

  const posterUrl = block.poster?.asset?.url

  return (
    <div className="container-custom">
      <div className="mx-auto max-w-5xl">
        {block.title && (
          <h2 className="mb-3 text-center font-caflisch text-3xl font-normal text-[#13302A] md:text-4xl">
            <AccentTitle text={block.title} />
          </h2>
        )}
        {block.description && (
          <p className="mx-auto mb-6 max-w-3xl text-center leading-7 text-ink/70">
            {block.description}
          </p>
        )}
        <video
          src={videoUrl}
          poster={posterUrl}
          controls
          playsInline
          preload="metadata"
          aria-label={block.title || block.description || videoLabel}
          className="mx-auto max-h-[75vh] w-full rounded-2xl bg-black shadow-lg"
        />
      </div>
    </div>
  )
}
