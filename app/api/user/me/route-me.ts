import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/server/prisma'
import { getAuthSession } from '@/lib/server/session'

export const dynamic = 'force-dynamic'

const updateSchema = z.object({
  username: z.string().trim().min(3).max(20).optional(),
  email: z.string().email().max(254).optional(),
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
      select: { id: true, username: true, email: true },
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
