import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/server/prisma'
import { matchStore } from '@/lib/server/game-engine/store'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'
import { getAuthSession } from '@/lib/server/session'
import { broadcastMatchUpdate } from '@/lib/server/realtime/pusher-server'

export const dynamic = 'force-dynamic'

const updateSchema = z.object({
  action: z.enum(['join', 'input', 'tick', 'finish']),
  side: z.enum(['left', 'right']).optional(),
  up: z.boolean().optional(),
  down: z.boolean().optional(),
  winner: z.enum(['left', 'right']).optional(),
})

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const [game, liveMatch] = await Promise.all([
    prisma.game.findUnique({
      where: { id: params.id },
      include: { participants: { include: { user: true } } },
    }),
    Promise.resolve(matchStore.get(params.id)),
  ])

  if (!game) {
    return NextResponse.json({ error: 'Partie introuvable.' }, { status: 404 })
  }

  return NextResponse.json({ game, liveMatch })
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getAuthSession()
    const body = await request.json()
    const parsed = updateSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Payload invalide.' }, { status: 400 })
    }

    const game = await prisma.game.findUnique({ where: { id: params.id } })
    if (!game) {
      return NextResponse.json({ error: 'Partie introuvable.' }, { status: 404 })
    }

    const action = parsed.data.action
    const side = parsed.data.side
    let liveMatch: MatchRuntimeState | null | undefined = matchStore.get(
      params.id
    )

    if (action === 'join') {
      if (!session?.user?.id || !side) {
        return NextResponse.json({ error: 'Connexion requise.' }, { status: 401 })
      }
      liveMatch = matchStore.join(params.id, side, session.user.id)
    }

    if (action === 'input') {
      if (!side) {
        return NextResponse.json({ error: 'Côté joueur requis.' }, { status: 400 })
      }
      liveMatch = matchStore.applyInput(params.id, side, {
        up: Boolean(parsed.data.up),
        down: Boolean(parsed.data.down),
      })
    }

    if (action === 'tick') {
      liveMatch = matchStore.tick(params.id)
    }

    if (action === 'finish') {
      const winnerSide = parsed.data.winner
      const participants = await prisma.gameParticipant.findMany({
        where: { gameId: params.id },
      })
      const winnerParticipant = participants.find(
        (participant) => participant.side.toLowerCase() === winnerSide
      )

      await prisma.game.update({
        where: { id: params.id },
        data: {
          status: 'FINISHED',
          finishedAt: new Date(),
          scoreLeft: liveMatch?.score.left ?? game.scoreLeft,
          scoreRight: liveMatch?.score.right ?? game.scoreRight,
          durationMs: liveMatch ? Date.now() - liveMatch.startedAt : game.durationMs,
          winnerUserId: winnerParticipant?.userId ?? null,
          winnerAi: winnerParticipant?.aiType ?? null,
        },
      })

      if (winnerParticipant?.userId) {
        await prisma.leaderboardEntry.upsert({
          where: { userId: winnerParticipant.userId },
          create: {
            userId: winnerParticipant.userId,
            wins: 1,
            points: 3,
          },
          update: {
            wins: { increment: 1 },
            points: { increment: 3 },
          },
        })
      }
    }

    if (!liveMatch) {
      return NextResponse.json({ error: 'Match live introuvable.' }, { status: 404 })
    }

    await broadcastMatchUpdate(params.id, { match: liveMatch })

    return NextResponse.json({ gameId: params.id, match: liveMatch })
  } catch (error) {
    return NextResponse.json(
      { error: 'Impossible de mettre à jour la partie.' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const success = matchStore.remove(params.id)

  await prisma.game.delete({ where: { id: params.id } }).catch(() => null)

  if (!success) {
    return NextResponse.json({ error: 'Partie introuvable.' }, { status: 404 })
  }

  return NextResponse.json({ message: 'Partie supprimée.' })
}

