import { NextResponse } from 'next/server'
import { AiType, GameMode, PlayerSide } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '@/lib/server/prisma'
import { getAuthSession } from '@/lib/server/session'
import { matchStore } from '@/lib/server/game-engine/store'

export const dynamic = 'force-dynamic'

const createGameSchema = z.object({
  mode: z.enum(['player-vs-player', 'player-vs-ai', 'ai-vs-ai', 'ai-auto']),
  player1AI: z.enum(['player', 'random', 'chaser', 'predictive', 'perfect']).default('player'),
  player2AI: z.enum(['player', 'random', 'chaser', 'predictive', 'perfect']).default('player'),
})

const modeMap: Record<string, GameMode> = {
  'player-vs-player': GameMode.PLAYER_VS_PLAYER,
  'player-vs-ai': GameMode.PLAYER_VS_AI,
  'ai-vs-ai': GameMode.AI_VS_AI,
  'ai-auto': GameMode.AI_AUTO,
}

const aiMap: Record<'random' | 'chaser' | 'predictive' | 'perfect', AiType> = {
  random: AiType.RANDOM,
  chaser: AiType.CHASER,
  predictive: AiType.PREDICTIVE,
  perfect: AiType.PERFECT,
}

export async function GET() {
  const [storedGames, liveMatches] = await Promise.all([
    prisma.game.findMany({
      take: 20,
      orderBy: { createdAt: 'desc' },
      include: { participants: true },
    }),
    Promise.resolve(matchStore.list()),
  ])

  return NextResponse.json({ games: storedGames, liveMatches })
}

export async function POST(request: Request) {
  try {
    const session = await getAuthSession()
    const body = await request.json()
    const parsed = createGameSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Payload invalide.' }, { status: 400 })
    }

    const { mode, player1AI, player2AI } = parsed.data
    const dbMode = modeMap[mode]
    const leftIsAi = player1AI !== 'player'
    const rightIsAi = player2AI !== 'player'

    const game = await prisma.game.create({
      data: {
        mode: dbMode,
        status: 'WAITING',
        participants: {
          create: [
            {
              side: PlayerSide.LEFT,
              userId: leftIsAi ? null : session?.user?.id ?? null,
              aiType: leftIsAi ? aiMap[player1AI as keyof typeof aiMap] : null,
            },
            {
              side: PlayerSide.RIGHT,
              userId: rightIsAi ? null : null,
              aiType: rightIsAi ? aiMap[player2AI as keyof typeof aiMap] : null,
            },
          ],
        },
      },
      include: { participants: true },
    })

    const liveMatch = matchStore.create({
      id: game.id,
      mode,
      leftKind: leftIsAi ? 'ai' : 'human',
      rightKind: rightIsAi ? 'ai' : 'human',
      leftAiType: leftIsAi ? (player1AI as 'random' | 'chaser' | 'predictive' | 'perfect') : undefined,
      rightAiType: rightIsAi ? (player2AI as 'random' | 'chaser' | 'predictive' | 'perfect') : undefined,
      leftUserId: leftIsAi ? undefined : session?.user?.id,
    })

    return NextResponse.json({ game, liveMatch }, { status: 201 })
  } catch (error) {
    return NextResponse.json(
      { error: 'Impossible de créer la partie.' },
      { status: 500 }
    )
  }
}

