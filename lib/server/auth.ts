import type { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { compare } from 'bcryptjs'
import { z } from 'zod'
import { UserRole } from '@prisma/client'
import { prisma } from '@/lib/server/prisma'
import { rateLimit } from '@/lib/server/http/rate-limit'

const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).max(128),
})

const isProd = process.env.NODE_ENV === 'production'

export const authOptions: NextAuthOptions = {
  // Obligatoire en production — sans secret → error=Configuration.
  secret: process.env.NEXTAUTH_SECRET,
  session: {
    strategy: 'jwt',
    maxAge: 60 * 60 * 24 * 7,
  },
  // Cookies sécurisés uniquement en HTTPS (prod).
  useSecureCookies: isProd,
  pages: {
    signIn: '/login',
  },
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        try {
          const parseResult = loginSchema.safeParse(credentials)
          if (!parseResult.success) {
            return null
          }

          const email = parseResult.data.email.toLowerCase().trim()
          // Anti brute-force (bcrypt coûteux) — 10 essais / 15 min par e-mail.
          const limited = rateLimit(`login:${email}`, 10, 15 * 60 * 1000)
          if (!limited.ok) {
            return null
          }

          const { password } = parseResult.data
          const user = await prisma.user.findUnique({ where: { email } })
          if (!user || user.blockedAt) {
            return null
          }

          const isValid = await compare(password, user.passwordHash)
          if (!isValid) {
            return null
          }

          return {
            id: user.id,
            email: user.email,
            name: user.username,
            role: user.role,
          }
        } catch {
          // Ne jamais révéler la cause (énumération / panne DB).
          return null
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id
        if (user.name) token.name = user.name
        if (user.email) token.email = user.email
        const role = (user as { role?: UserRole }).role
        if (role) {
          token.role = role
        }
      }

      // Sync rôle / blocage depuis la DB à chaque refresh de token.
      if (token.sub) {
        try {
          const dbUser = await prisma.user.findUnique({
            where: { id: token.sub },
            select: {
              username: true,
              email: true,
              role: true,
              blockedAt: true,
            },
          })
          if (!dbUser || dbUser.blockedAt) {
            return { ...token, sub: undefined, role: undefined, blocked: true }
          }
          token.name = dbUser.username
          token.email = dbUser.email
          token.role = dbUser.role
          token.blocked = false
        } catch {
          /* conserve le token actuel */
        }
      }

      return token
    },
    async session({ session, token }) {
      if (session.user && token.sub && !token.blocked) {
        session.user.id = token.sub
        if (typeof token.name === 'string') {
          session.user.name = token.name
        }
        if (typeof token.email === 'string') {
          session.user.email = token.email
        }
        if (token.role === UserRole.ADMIN || token.role === UserRole.PLAYER) {
          session.user.role = token.role
        } else {
          session.user.role = UserRole.PLAYER
        }
      }
      return session
    },
  },
}
