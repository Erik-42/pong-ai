import { compare } from 'bcryptjs'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/server/prisma'
import { getAuthSession } from '@/lib/server/session'
import { clientIp, rateLimit } from '@/lib/server/http/rate-limit'
import { purgeUserRuntime } from '@/lib/server/admin/purge-user-runtime'

export const dynamic = 'force-dynamic'

const updateSchema = z.object({
  username: z.string().trim().min(3).max(20).optional(),
  email: z.string().email().max(254).optional(),
})

const deleteSchema = z.object({
  password: z.string().min(8).max(128),
})

/** GET /api/user/me — profil courant. */
export async function GET() {
  try {
    const session = await getAuthSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Connexion requise.' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, username: true, email: true, role: true },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'Utilisateur introuvable.' },
        { status: 404 }
      )
    }

    return NextResponse.json({ user })
  } catch {
    return NextResponse.json(
      { error: 'Impossible de charger le profil.' },
      { status: 500 }
    )
  }
}

/** PATCH /api/user/me — username / email. */
export async function PATCH(request: Request) {
  try {
    const session = await getAuthSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Connexion requise.' }, { status: 401 })
    }

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Corps JSON invalide.' }, { status: 400 })
    }

    const parsed = updateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Données invalides.' }, { status: 400 })
    }

    const username = parsed.data.username?.trim()
    const email = parsed.data.email?.toLowerCase().trim()
    if (!username && !email) {
      return NextResponse.json(
        { error: 'Aucune modification fournie.' },
        { status: 400 }
      )
    }

    if (username || email) {
      const conflict = await prisma.user.findFirst({
        where: {
          AND: [
            { id: { not: session.user.id } },
            {
              OR: [
                ...(username ? [{ username }] : []),
                ...(email ? [{ email }] : []),
              ],
            },
          ],
        },
        select: { id: true },
      })
      if (conflict) {
        return NextResponse.json(
          { error: 'Nom d’utilisateur ou e-mail déjà utilisé.' },
          { status: 409 }
        )
      }
    }

    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        ...(username ? { username } : {}),
        ...(email ? { email } : {}),
      },
      select: { id: true, username: true, email: true },
    })
    return NextResponse.json({ user })
  } catch {
    return NextResponse.json(
      { error: 'Impossible de mettre à jour le profil.' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/user/me — suppression définitive du compte (mot de passe requis).
 * Leaderboard en cascade ; participants de parties → userId null.
 */
export async function DELETE(request: Request) {
  try {
    const session = await getAuthSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Connexion requise.' }, { status: 401 })
    }

    const userId = session.user.id
    const ip = clientIp(request)
    const limited = rateLimit(`account-delete:${userId}:${ip}`, 3, 60 * 60 * 1000)
    if (!limited.ok) {
      return NextResponse.json(
        { error: 'Trop de tentatives. Réessaie plus tard.' },
        {
          status: 429,
          headers: { 'Retry-After': String(limited.retryAfterSec) },
        }
      )
    }

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Corps JSON invalide.' }, { status: 400 })
    }

    const parsed = deleteSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Mot de passe requis pour supprimer le compte.' },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    })
    if (!user) {
      return NextResponse.json(
        { error: 'Utilisateur introuvable.' },
        { status: 404 }
      )
    }

    const valid = await compare(parsed.data.password, user.passwordHash)
    if (!valid) {
      return NextResponse.json(
        { error: 'Mot de passe incorrect.' },
        { status: 403 }
      )
    }

    purgeUserRuntime(userId)
    await prisma.user.delete({ where: { id: userId } })

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json(
      { error: 'Impossible de supprimer le compte.' },
      { status: 500 }
    )
  }
}
