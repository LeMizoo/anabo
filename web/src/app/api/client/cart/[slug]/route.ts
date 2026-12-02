import { NextResponse } from 'next/server'
import { getCurrentCustomerAccount } from '@/lib/customer-account'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'

type RouteContext = {
  params: Promise<{ slug: string }>
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const account = await getCurrentCustomerAccount()
  if (!account) return NextResponse.json({ error: 'Connexion Google requise.' }, { status: 401 })

  const { slug } = await params
  await prisma.customerCartItem.deleteMany({
    where: { googleSubject: account.googleSubject, circuitSlug: slug },
  })

  return new NextResponse(null, { status: 204 })
}
