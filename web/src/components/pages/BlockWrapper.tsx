import type { ReactNode } from 'react'
import type { BlockSettings } from '@/lib/types'

type Props = {
  settings?: BlockSettings
  children: ReactNode
  className?: string
}

const BG_CLASSES = {
  white: 'bg-cream-light dark:bg-gray-900 text-ink dark:text-gray-100',
  cream: 'bg-cream dark:bg-gray-800 text-ink dark:text-gray-100',
  navy: 'bg-[#13302A] text-white',
}

const SPACING_CLASSES = {
  sm: 'py-5 md:py-7',
  md: 'py-9 md:py-14',
  lg: 'py-12 md:py-20',
}

export function BlockWrapper({ settings, children, className = '' }: Props) {
  if (settings?.hidden) return null

  const bgClass = BG_CLASSES[settings?.background || 'white']
  const spacingClass = SPACING_CLASSES[settings?.spacing || 'md']
  const contentWidth = settings?.contentWidth || 'standard'

  return (
    <section
      id={settings?.anchorId}
      data-block-width={contentWidth}
      className={`${bgClass} ${spacingClass} scroll-mt-24 ${className}`}
    >
      {children}
    </section>
  )
}
