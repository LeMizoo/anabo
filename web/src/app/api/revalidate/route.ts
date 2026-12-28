import { revalidatePath, revalidateTag } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'
import { parseBody } from 'next-sanity/webhook'
import { SANITY_TAG } from '@/lib/content'

/**
 * Webhook Sanity (Studio > API > Webhooks, secret SANITY_REVALIDATE_SECRET) : appelé à chaque publication.
 * Vide tout le cache des pages (layout racine) et les données marquées « sanity » (catalogue des circuits,
 * fiches PDF), pour que la modification soit en ligne tout de suite au lieu d'attendre les 5 minutes.
 */
export async function POST(req: NextRequest) {
  try {
    const { body, isValidSignature } = await parseBody<{ _type?: string; slug?: string }>(
      req,
      process.env.SANITY_REVALIDATE_SECRET,
      true, // attend que le contenu publié soit lisible par l'API avant de répondre
    )

    if (!isValidSignature) {
      return new Response('Invalid signature', { status: 401 })
    }

    if (!body?._type) {
      return new Response('Bad Request', { status: 400 })
    }

    // « Rien à reporter » et correspondance des blocs (alignement automatique) : documents internes, jamais affiché sur le site, pas de vidage du cache
    if (body._type === 'translationCheck' || body._type === 'blockLinks') {
      return NextResponse.json({ revalidated: false, type: body._type, now: Date.now() })
    }

    revalidateTag(SANITY_TAG)
    revalidatePath('/', 'layout')

    return NextResponse.json({ revalidated: true, type: body._type, now: Date.now() })
  } catch (err) {
    console.error('Revalidate error:', err)
    return new Response('Internal Server Error', { status: 500 })
  }
}
