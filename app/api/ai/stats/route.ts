import { NextResponse } from 'next/server'
import { AiType } from '@prisma/client'
import { prisma } from '@/lib/server/prisma'

export const dynamic = 'force-dynamic'

interface AIStats {
  random: { wins: number; losses: number }
  chaser: { wins: number; losses: number }
  predictive: { wins: number; losses: number }
  perfect: { wins: number; losses: number }
}

const defaultStats: AIStats = {
  random: { wins: 0, losses: 0 },
  chaser: { wins: 0, losses: 0 },
  predictive: { wins: 0, losses: 0 },
  perfect: { wins: 0, losses: 0 },
}

export async function GET() {
  const games = await prisma.game.findMany({
    where: { status: 'FINISHED' },
    select: {
      winnerAi: true,
      participants: {
        select: { aiType: true },
      },
    },
  })

  const stats: AIStats = JSON.parse(JSON.stringify(defaultStats))

  const toKey = (aiType: AiType | null) => {
    if (!aiType) return null
    return aiType.toLowerCase() as keyof AIStats
  }

  for (const game of games) {
    const winnerKey = toKey(game.winnerAi)
    if (winnerKey) {
      stats[winnerKey].wins += 1
    }
    for (const participant of game.participants) {
      const key = toKey(participant.aiType)
      if (key && key !== winnerKey) {
        stats[key].losses += 1
      }
    }
  }

  return NextResponse.json({ stats })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { winner, loser } = body

    return NextResponse.json(
      {
        message:
          'Les statistiques IA sont calculées automatiquement depuis les matchs terminés.',
        winner,
        loser,
      },
      { status: 200 }
    )
  } catch (error) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}

