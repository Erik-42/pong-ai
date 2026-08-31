import { hash } from 'bcryptjs'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/server/prisma'
import { clientIp, rateLimit } from '@/lib/server/http/rate-limit'

export const dynamic = 'force-dynamic'

const registerSchema = z.object({
  username: z.string().trim().min(3).max(20),
  email: z.string().email().max(254),
  password: z.string().min(8).max(128),
})

export async function POST(request: Request) {
  try {
    const ip = clientIp(request)
    const limited = rateLimit(`register:${ip}`, 5, 60 * 60 * 1000)
    if (!limited.ok) {
      return NextResponse.json(
        { error: 'Trop de tentatives. Réessaie plus tard.' },
        {
          status: 429,
          headers: { 'Retry-After': String(limited.retryAfterSec) },
        }
      )
    }

    const body = await request.json()
    const parseResult = registerSchema.safeParse(body)

    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Données invalides.' },
        { status: 400 }
      )
    }

    const username = parseResult.data.username.trim()
    const email = parseResult.data.email.toLowerCase().trim()
    const { password } = parseResult.data

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'Utilisateur déjà existant.' },
        { status: 409 }
      )
    }

    const passwordHash = await hash(password, 12)

    const user = await prisma.user.create({
      data: {
        username,
        email,
        passwordHash,
      },
      select: {
        id: true,
        username: true,
        email: true,
      },
    })

    return NextResponse.json({ user }, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: 'Impossible de créer le compte.' },
      { status: 500 }
    )
  }
}
