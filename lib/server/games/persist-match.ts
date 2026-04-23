import { GameStatus, PlayerSide } from '@prisma/client'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'
import { prisma } from '@/lib/server/prisma'

export async function persistFinishedMatch(match: MatchRuntimeState) {
  if (!match.winner || match.status !== 'finished') {
    return
  }

  const winnerSide =
    match.winner === 'left' ? PlayerSide.LEFT : PlayerSide.RIGHT
  const loserSide =
    match.winner === 'left' ? PlayerSide.RIGHT : PlayerSide.LEFT

  await prisma.$transaction(async (tx) => {
    const game = await tx.game.findUnique({
      where: { id: match.id },
      include: { participants: true },
    })

    if (!game || game.status === GameStatus.FINISHED) {
      return
    }

    const winnerP = game.participants.find((p) => p.side === winnerSide)
    const loserP = game.participants.find((p) => p.side === loserSide)

    await tx.game.update({
      where: { id: match.id },
      data: {
        status: GameStatus.FINISHED,
        finishedAt: new Date(),
        scoreLeft: match.score.left,
        scoreRight: match.score.right,
        durationMs: Math.max(0, Date.now() - match.startedAt),
        winnerUserId: winnerP?.userId ?? null,
        winnerAi: winnerP?.aiType ?? null,
      },
    })

    if (winnerP?.userId) {
      await tx.leaderboardEntry.upsert({
        where: { userId: winnerP.userId },
        create: {
          userId: winnerP.userId,
          wins: 1,
          points: 3,
        },
        update: {
          wins: { increment: 1 },
          points: { increment: 3 },
        },
      })
    }

    if (loserP?.userId) {
      await tx.leaderboardEntry.upsert({
        where: { userId: loserP.userId },
        create: {
          userId: loserP.userId,
          losses: 1,
        },
        update: {
          losses: { increment: 1 },
        },
      })
    }
  })
}
