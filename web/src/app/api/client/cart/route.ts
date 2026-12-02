import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getCurrentCustomerAccount } from '@/lib/customer-account'
import { prisma } from '@/lib/prisma'
import { sanityClient } from '@/lib/sanity'
import { circuitsQuery } from '@/lib/queries'
import type { Circuit } from '@/lib/types'

export const runtime = 'nodejs'

const addItemSchema = z.object({
  slug: z.string().trim().min(1).max(191).regex(/^[a-z0-9-]+$/),
  locale: z.enum(['fr', 'en', 'it']).default('fr'),
})

export async function GET() {
  const account = await getCurrentCustomerAccount()
  if (!account) return NextResponse.json({ error: 'Connexion Google requise.' }, { status: 401 })

  const items = await prisma.customerCartItem.findMany({
    where: { googleSubject: account.googleSubject },
    orderBy: { createdAt: 'asc' },
    select: { circuitSlug: true, circuitTitle: true, createdAt: true },
  })

  return NextResponse.json({ items })
}

export async function POST(request: Request) {
  const account = await getCurrentCustomerAccount()
  if (!account) return NextResponse.json({ error: 'Connexion Google requise.' }, { status: 401 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 })
  }

  const parsed = addItemSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Circuit invalide.' }, { status: 400 })

  let circuits = await sanityClient.fetch<Circuit[]>(
    circuitsQuery,
    { locale: parsed.data.locale },
    { cache: 'no-store' },
  )
  let circuit = circuits.find((item) => item.slug === parsed.data.slug)

  if (!circuit && parsed.data.locale !== 'fr') {
    circuits = await sanityClient.fetch<Circuit[]>(
      circuitsQuery,
      { locale: 'fr' },
      { cache: 'no-store' },
    )
    circuit = circuits.find((item) => item.slug === parsed.data.slug)
  }

  if (!circuit) return NextResponse.json({ error: 'Circuit introuvable.' }, { status: 404 })

  const item = await prisma.customerCartItem.upsert({
    where: {
      googleSubject_circuitSlug: {
        googleSubject: account.googleSubject,
        circuitSlug: circuit.slug,
      },
    },
    create: {
      googleSubject: account.googleSubject,
      circuitSlug: circuit.slug,
      circuitTitle: circuit.title,
    },
    update: { circuitTitle: circuit.title },
    select: { circuitSlug: true, circuitTitle: true, createdAt: true },
  })

  return NextResponse.json({ item }, { status: 201 })
}
