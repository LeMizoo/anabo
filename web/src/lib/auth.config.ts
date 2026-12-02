import type { NextAuthConfig } from 'next-auth'

export const authConfig = {
  pages: {
    signIn: '/admin/login',
  },
  session: {
    strategy: 'jwt',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const role = (user as { role?: string }).role
        if (role) token.role = role
        else delete token.role
        token.id = user.id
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
  providers: [], // rempli dans auth.ts
} satisfies NextAuthConfig