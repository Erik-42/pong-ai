import type { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { compare } from 'bcryptjs'
import { z } from 'zod'
import { prisma } from '@/lib/server/prisma'
import { rateLimitCheck, rateLimitClear, rateLimitHit } from '@/lib/server/http/rate-limit'

const loginSchema = z.object({
  /** Email ou pseudo (champ « email » NextAuth). */
  email: z.string().trim().min(3).max(254),
  password: z.string().min(8).max(128),
})

const isProd = process.env.NODE_ENV === 'production'

/** Rôles en littéraux — évite `UserRole.ADMIN` undefined (bundle Prisma/webpack). */
type AppRole = 'PLAYER' | 'ADMIN'

function asAppRole(value: unknown): AppRole {
  return value === 'ADMIN' ? 'ADMIN' : 'PLAYER'
}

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

          const login = parseResult.data.email.toLowerCase().trim()
          const loginKey = `login:${login}`
          // Anti brute-force : uniquement les échecs comptent (pas les succès).
          const limited = rateLimitCheck(loginKey, 20, 15 * 60 * 1000)
          if (!limited.ok) {
            return null
          }

          const { password } = parseResult.data
          const user =
            (await prisma.user.findUnique({ where: { email: login } })) ??
            (await prisma.user.findFirst({
              where: { username: { equals: login, mode: 'insensitive' } },
            }))
          if (!user || user.blockedAt) {
            rateLimitHit(loginKey, 20, 15 * 60 * 1000)
            return null
          }

          const isValid = await compare(password, user.passwordHash)
          if (!isValid) {
            rateLimitHit(loginKey, 20, 15 * 60 * 1000)
            return null
          }

          rateLimitClear(loginKey)

          return {
            id: user.id,
            email: user.email,
            name: user.username,
            role: asAppRole(user.role),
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
        token.name = user.name
        token.email = user.email
        token.blocked = false
      }

      // Sync depuis la DB (rôle / blocage). Ne jamais effacer `token.sub`.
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
            token.blocked = true
            return token
          }

          token.blocked = false
          token.name = dbUser.username
          token.email = dbUser.email
          token.role = asAppRole(dbUser.role)
        } catch {
          /* conserve le token actuel */
        }
      }

      return token
    },
    async session({ session, token }) {
      if (token.blocked || !token.sub) {
        return { ...session, user: undefined as unknown as typeof session.user }
      }

      if (session.user) {
        session.user.id = token.sub
        if (typeof token.name === 'string') {
          session.user.name = token.name
        }
        if (typeof token.email === 'string') {
          session.user.email = token.email
        }
        session.user.role = asAppRole(token.role)
      }
      return session
    },
  },
}
