import 'server-only'
import { getMessages } from 'next-intl/server'
import type { Locale } from '@/lib/i18n'
import type { Copy } from '@/lib/copy'

/** Textes d'une rubrique (namespace) pour une langue, côté serveur. */
export async function getCopy(namespace: string, locale?: Locale): Promise<Copy> {
  const messages = (await getMessages(locale ? { locale } : undefined)) as Record<string, Copy | undefined>
  return messages[namespace] || {}
}
