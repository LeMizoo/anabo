import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function getCurrentCustomerAccount() {
  const session = await auth()
  const user = session?.user
  if (user?.role !== 'CLIENT' || !user.id || !user.email) return null

  const account = await prisma.customerAccount.findUnique({
    where: { googleSubject: user.id },
  })

  if (!account || account.email !== user.email.trim().toLowerCase()) return null
  return account
}
