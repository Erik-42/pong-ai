import { NextResponse } from 'next/server'
import { prisma } from '@/lib/server/prisma'

export const dynamic = 'force-dynamic'

/** Classement public (top 20) — hors comptes admin. */
export async function GET() {
  try {
    const leaderboard = await prisma.leaderboardEntry.findMany({
      where: { user: { role: 'PLAYER' } },
      orderBy: [{ points: 'desc' }, { wins: 'desc' }],
      take: 20,
      include: {
        user: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    })

    return NextResponse.json({ leaderboard })
  } catch {
    return NextResponse.json(
      { error: 'Impossible de charger le classement.' },
      { status: 500 }
    )
  }
}
