import { compare } from 'bcryptjs'
import type { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { z } from 'zod'
import { prisma } from '@/lib/server/prisma'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

export const authOptions: NextAuthOptions = {
  // Obligatoire en production (Vercel / VPS). Sans ça → error=Configuration.
  secret: process.env.NEXTAUTH_SECRET,
  session: {
    strategy: 'jwt',
  },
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
        const parseResult = loginSchema.safeParse(credentials)

        if (!parseResult.success) {
          return null
        }

        const { email, password } = parseResult.data
        const user = await prisma.user.findUnique({ where: { email } })

        if (!user) {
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
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.sub = user.id
        if (user.name) token.name = user.name
        if (user.email) token.email = user.email
      }
      if (trigger === 'update' && session) {
        const next = session as { name?: string; email?: string }
        if (typeof next.name === 'string') token.name = next.name
        if (typeof next.email === 'string') token.email = next.email
      }
      return token
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub
        if (typeof token.name === 'string') {
          session.user.name = token.name
        }
        if (typeof token.email === 'string') {
          session.user.email = token.email
        }
      }
      return session
    },
  },
}
