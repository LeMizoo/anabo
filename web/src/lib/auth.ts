import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import Google from 'next-auth/providers/google'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { authConfig } from './auth.config'

const googleClientId = process.env.AUTH_GOOGLE_CLIENT_ID
const googleClientSecret = process.env.AUTH_GOOGLE_CLIENT_SECRET
export const googleLoginEnabled = Boolean(googleClientId && googleClientSecret)

// Protection contre les essais de mots de passe en série :
// 5 échecs en 15 minutes pour un même e-mail bloquent ce compte 15 minutes.
const MAX_FAILURES = 5
const WINDOW_MS = 15 * 60 * 1000
const failures = new Map<string, { count: number; first: number }>()

function isLocked(email: string) {
  const entry = failures.get(email)
  if (!entry) return false
  if (Date.now() - entry.first > WINDOW_MS) {
    failures.delete(email)
    return false
  }
  return entry.count >= MAX_FAILURES
}

function recordFailure(email: string) {
  const entry = failures.get(email)
  if (!entry || Date.now() - entry.first > WINDOW_MS) {
    failures.set(email, { count: 1, first: Date.now() })
  } else {
    entry.count++
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Mot de passe', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const email = String(credentials.email).trim().toLowerCase().slice(0, 191)

        if (isLocked(email)) {
          console.warn('[auth] Connexion temporairement bloquée pour', email)
          return null
        }

        const user = await prisma.adminUser.findUnique({
          where: { email },
        })

        if (!user || !user.active) {
          recordFailure(email)
          return null
        }

        const isValid = await bcrypt.compare(
          String(credentials.password),
          user.passwordHash
        )

        if (!isValid) {
          recordFailure(email)
          return null
        }

        failures.delete(email)

        await prisma.adminUser.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        })

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        }
      },
    }),
    ...(googleLoginEnabled
      ? [
          Google({
            clientId: googleClientId!,
            clientSecret: googleClientSecret!,
            authorization: { params: { prompt: 'select_account' } },
          }),
        ]
      : []),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account, profile }) {
      if (account?.provider !== 'google') return true

      const googleProfile = profile as { sub?: string; email_verified?: boolean } | undefined
      const googleSubject = googleProfile?.sub
      const email = user.email?.trim().toLowerCase()

      if (!googleSubject || googleProfile?.email_verified !== true || !email) {
        return false
      }

      try {
        const [bySubject, byEmail] = await Promise.all([
          prisma.customerAccount.findUnique({ where: { googleSubject } }),
          prisma.customerAccount.findUnique({ where: { email } }),
        ])

        if (bySubject && byEmail && bySubject.googleSubject !== byEmail.googleSubject) {
          return false
        }

        if (bySubject) {
          await prisma.customerAccount.update({
            where: { googleSubject },
            data: { email, name: user.name || null },
          })
        } else if (byEmail) {
          if (byEmail.googleSubject !== googleSubject) return false
          await prisma.customerAccount.update({
            where: { email },
            data: { name: user.name || null },
          })
        } else {
          await prisma.customerAccount.create({
            data: { googleSubject, email, name: user.name || null },
          })
        }

        return true
      } catch (error) {
        console.error('[auth] Impossible de créer ou actualiser le compte client Google :', error)
        return false
      }
    },
    async jwt({ token, user, account, profile }) {
      if (user) {
        if (account?.provider === 'google') {
          // Auth.js remplace user.id par un identifiant aléatoire pour les connexions OAuth :
          // le compte client est identifié par l'identifiant Google (sub), conservé dans providerAccountId.
          token.role = 'CLIENT'
          token.id = account.providerAccountId || (profile as { sub?: string } | undefined)?.sub || user.id
        } else {
          const role = (user as { role?: string }).role
          if (role) token.role = role
          else delete token.role
          token.id = user.id
        }
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        if (typeof token.role === 'string') session.user.role = token.role
        else delete session.user.role
        session.user.id = typeof token.id === 'string' ? token.id : token.sub || ''
      }
      return session
    },
  },
})