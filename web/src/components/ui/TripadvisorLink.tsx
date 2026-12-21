import { ExternalLink } from 'lucide-react'
import { TRIPADVISOR_URL } from '@/lib/tripadvisor'
import { useCopy } from '@/lib/use-copy'

/** Lien vers les avis Tripadvisor (texte seul, sans script ni widget). */
export function TripadvisorLink({ className = '' }: { locale?: string; className?: string }) {
  const word = useCopy('vonjyWord')
  return (
    <a href={TRIPADVISOR_URL} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline ${className}`}>
      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
      {word.link}
    </a>
  )
}
