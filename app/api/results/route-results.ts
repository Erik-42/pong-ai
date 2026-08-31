import { NextResponse } from 'next/server'
import { prisma } from '@/lib/server/prisma'
import { getAuthSession } from '@/lib/server/session'
import { isAdminUserId } from '@/lib/server/admin/is-admin'

export const dynamic = 'force-dynamic'

/** Historique des parties du joueur connecté (vide pour l’admin). */
export async function GET() {
  try {
    const session = await getAuthSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Connexion requise.' }, { status: 401 })
    }

    if (await isAdminUserId(session.user.id)) {
      return NextResponse.json({ results: [] })
    }

    const results = await prisma.game.findMany({
      where: {
        participants: {
          some: {
            userId: session.user.id,
          },
        },
      },
      include: {
        participants: {
          include: {
            user: {
              select: { username: true },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 20,
    })

    return NextResponse.json({ results })
  } catch {
    return NextResponse.json(
      { error: 'Impossible de charger l’historique.' },
      { status: 500 }
    )
  }
}
