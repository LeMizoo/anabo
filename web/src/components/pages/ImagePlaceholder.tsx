import { Image as ImageIcon } from 'lucide-react'
import type { Locale } from '@/lib/i18n'
import { useCopy } from '@/lib/use-copy'

type Props = {
  locale: Locale
  className?: string
  variant?: 'tile' | 'cover'
}


export function ImagePlaceholder({
  className = '',
  variant = 'tile',
}: Props) {
  const isCover = variant === 'cover'
  const copy = useCopy('imagePlaceholder')

  return (
    <div
      role="img"
      aria-label={copy.label}
      className={`relative flex h-full w-full flex-col items-center justify-center gap-3 overflow-hidden ${
        isCover
          ? 'bg-gradient-to-br from-slate-700 via-[#13302A] to-slate-900 text-white/75'
          : 'border border-slate-200 bg-gradient-to-br from-slate-100 via-stone-100 to-amber-50 text-slate-400'
      } ${className}`}
    >
      <div
        aria-hidden="true"
        className={`absolute -right-8 -top-10 h-40 w-40 rounded-full ${
          isCover ? 'bg-white/10' : 'bg-accent/10'
        }`}
      />
      <ImageIcon
        size={34}
        strokeWidth={1.5}
        aria-hidden="true"
        className="relative"
      />
      <span className="relative text-sm font-medium">{copy.label}</span>
    </div>
  )
}
