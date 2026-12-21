import { useMessages } from 'next-intl'
import type { Copy } from '@/lib/copy'

/** Textes d'une rubrique (namespace) dans la langue de la page : composants navigateur et composants serveur non async. */
export function useCopy(namespace: string): Copy {
  const messages = useMessages() as Record<string, Copy | undefined>
  return messages[namespace] || {}
}
