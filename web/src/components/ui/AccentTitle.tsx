import type { ReactNode } from 'react'

const TRAILING = /([\s ]*[.!?…:;]+)$/u
// Séparateurs après lesquels la fin du titre est mise en valeur (phrase en deux temps).
const SEPARATORS = ['. ', ' : ', ': ', ' — ', ' – ', ' - ', '? ', '! ', ', ']

/**
 * Découpe un titre pour la charte : la fin (dernière proposition, sinon dernier mot)
 * est rendue en serif italique terre rouge. Un titre d'un seul mot reste sobre.
 */
export function splitAccent(raw: string): { head: string; accent: string; tail: string } {
  const text = raw.trim()
  const trailing = text.match(TRAILING)?.[1] || ''
  const body = trailing ? text.slice(0, -trailing.length) : text

  let cut = -1
  let sepLength = 0
  for (const sep of SEPARATORS) {
    const index = body.lastIndexOf(sep)
    if (index > 0 && index + sep.length < body.length && index > cut) {
      cut = index
      sepLength = sep.length
    }
  }
  if (cut > 0) {
    const accent = body.slice(cut + sepLength)
    // Une fin trop longue reste lisible en mettant seulement ses derniers mots en valeur.
    if (accent.split(/\s+/).length <= 5) {
      return { head: body.slice(0, cut + sepLength), accent, tail: trailing }
    }
  }

  const words = body.split(/(\s+)/u)
  const tokens = words.filter((word) => word.trim())
  if (tokens.length < 2) return { head: text, accent: '', tail: '' }

  // Dernier mot, ou les deux derniers s'il est très court (« Nosy Be », « RN 7 »).
  const last = tokens[tokens.length - 1]
  const take = last.replace(/[^\p{L}\p{N}]/gu, '').length <= 3 && tokens.length > 2 ? 2 : 1
  let count = 0
  let index = words.length
  while (index > 0 && count < take) {
    index -= 1
    if (words[index].trim()) count += 1
  }
  return { head: words.slice(0, index).join(''), accent: words.slice(index).join(''), tail: trailing }
}

export function AccentTitle({ text, light = false }: { text?: string | null; light?: boolean }): ReactNode {
  if (!text) return null
  const { head, accent, tail } = splitAccent(text)
  if (!accent) return text
  return (
    <>
      {head}
      <span className={light ? 'title-accent title-accent-light' : 'title-accent'}>{accent}</span>
      {tail}
    </>
  )
}
