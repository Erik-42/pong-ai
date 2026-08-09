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

const AI_KEYS: (keyof AIStats)[] = [
  'random',
  'chaser',
  'predictive',
  'perfect',
]

function toKey(aiType: AiType | null | undefined): keyof AIStats | null {
  if (!aiType) return null
  const key = aiType.toLowerCase() as keyof AIStats
  return AI_KEYS.includes(key) ? key : null
}

/**
 * Stats agrégées publiques (pas de données personnelles).
 * Agrégations SQL — évite de charger toutes les parties en mémoire.
 */
export async function GET() {
  try {
    const [winsByAi, participations] = await Promise.all([
      prisma.game.groupBy({
        by: ['winnerAi'],
        where: { status: 'FINISHED', winnerAi: { not: null } },
        _count: { _all: true },
      }),
      prisma.gameParticipant.groupBy({
        by: ['aiType'],
        where: {
          aiType: { not: null },
          game: { status: 'FINISHED' },
        },
        _count: { _all: true },
      }),
    ])

    const stats: AIStats = {
      random: { wins: 0, losses: 0 },
      chaser: { wins: 0, losses: 0 },
      predictive: { wins: 0, losses: 0 },
      perfect: { wins: 0, losses: 0 },
    }

    for (const row of winsByAi) {
      const key = toKey(row.winnerAi)
      if (key) {
        stats[key].wins = row._count._all
      }
    }

    for (const row of participations) {
      const key = toKey(row.aiType)
      if (!key) continue
      const wins = stats[key].wins
      stats[key].losses = Math.max(0, row._count._all - wins)
    }

    return NextResponse.json({ stats })
  } catch {
    return NextResponse.json({ stats: defaultStats })
  }
}
