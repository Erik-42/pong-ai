import { NextResponse } from 'next/server'
import { prisma } from '@/lib/server/prisma'

export const dynamic = 'force-dynamic'

export async function GET() {
  const leaderboard = await prisma.leaderboardEntry.findMany({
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
}
