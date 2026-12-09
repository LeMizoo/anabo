import { Prado4x4Icon } from '@/components/ui/Prado4x4Icon'

/** Petit Prado qui roule sur une onde : indicateur de chargement aux couleurs du site. */
export function RoadLoader({ label, className = '' }: { label: string; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={`flex flex-col items-center justify-center gap-3 ${className}`}>
      <svg viewBox="0 0 160 48" className="h-12 w-40" fill="none" aria-hidden="true">
        <path id="road-loader-wave" d="M4 36c26-12 46 8 76 0s50-12 76 0" stroke="currentColor" strokeOpacity=".25" strokeWidth="1.5" className="text-accent" />
        <g className="road-loader-car text-accent">
          <Prado4x4Icon transform="translate(-16 -24) scale(.5)" />
        </g>
      </svg>
      <span className="sr-only">{label}</span>
    </div>
  )
}
