import {
  AiType,
  GameMode,
  GameStatus,
  PlayerSide,
} from '@prisma/client'
import { prisma } from '@/lib/server/prisma'
import { matchStore } from '@/lib/server/game-engine/store'
import type {
  MatchRuntimeState,
  PlayerSide as RuntimeSide,
} from '@/lib/server/game-engine/types'
import { broadcastMatchUpdate } from '@/lib/server/realtime/pusher-server'
import { persistFinishedMatch } from '@/lib/server/games/persist-match'
import {
  createGameBodySchema,
  updateGameBodySchema,
} from '@/lib/server/games/schemas'

const modeMap: Record<string, GameMode> = {
  'player-vs-player': GameMode.PLAYER_VS_PLAYER,
  'player-vs-ai': GameMode.PLAYER_VS_AI,
  'ai-vs-ai': GameMode.AI_VS_AI,
  'ai-auto': GameMode.AI_AUTO,
}

const aiMap: Record<
  'random' | 'chaser' | 'predictive' | 'perfect',
  AiType
> = {
  random: AiType.RANDOM,
  chaser: AiType.CHASER,
  predictive: AiType.PREDICTIVE,
  perfect: AiType.PERFECT,
}

export type ServiceError = { ok: false; status: number; message: string }
export type ServiceOk<T> = { ok: true; data: T }
export type ServiceResult<T> = ServiceOk<T> | ServiceError

function err(status: number, message: string): ServiceError {
  return { ok: false, status, message }
}

export async function listGames(options?: {
  openLobbies?: boolean
}): Promise<
  ServiceResult<{
    games: Awaited<ReturnType<typeof prisma.game.findMany>>
    liveMatches: ReturnType<typeof matchStore.list>
  }>
> {
  const where =
    options?.openLobbies === true
      ? {
          status: GameStatus.WAITING,
          mode: GameMode.PLAYER_VS_PLAYER,
        }
      : undefined

  const games = await prisma.game.findMany({
    where,
    take: 50,
    orderBy: { createdAt: 'desc' },
    include: {
      participants: { include: { user: { select: { id: true, username: true } } } },
    },
  })

  return {
    ok: true,
    data: { games, liveMatches: matchStore.list() },
  }
}

export async function createGame(
  body: unknown,
  userId: string | undefined
): Promise<
  ServiceResult<{
    game: Awaited<ReturnType<typeof prisma.game.create>>
    liveMatch: NonNullable<ReturnType<typeof matchStore.get>>
  }>
> {
  const parsed = createGameBodySchema.safeParse(body)
  if (!parsed.success) {
    return err(400, 'Payload invalide.')
  }

  const { mode, player1AI, player2AI } = parsed.data
  const leftIsAi = player1AI !== 'player'
  const rightIsAi = player2AI !== 'player'

  if ((!leftIsAi || !rightIsAi) && !userId) {
    return err(401, 'Connexion requise pour ce mode de jeu.')
  }

  let leftUserId: string | undefined
  let rightUserId: string | undefined

  if (!leftIsAi) {
    leftUserId = userId
  }
  if (!rightIsAi) {
    if (mode === 'player-vs-player') {
      rightUserId = undefined
    } else {
      rightUserId = userId
    }
  }

  const dbMode = modeMap[mode]
  const initialStatus =
    mode === 'player-vs-player' ? GameStatus.WAITING : GameStatus.PLAYING

  const game = await prisma.game.create({
    data: {
      mode: dbMode,
      status: initialStatus,
      participants: {
        create: [
          {
            side: PlayerSide.LEFT,
            userId: leftIsAi ? null : leftUserId ?? null,
            aiType: leftIsAi ? aiMap[player1AI as keyof typeof aiMap] : null,
          },
          {
            side: PlayerSide.RIGHT,
            userId: rightIsAi ? null : rightUserId ?? null,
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
    leftAiType: leftIsAi
      ? (player1AI as 'random' | 'chaser' | 'predictive' | 'perfect')
      : undefined,
    rightAiType: rightIsAi
      ? (player2AI as 'random' | 'chaser' | 'predictive' | 'perfect')
      : undefined,
    leftUserId,
    rightUserId,
  })

  return { ok: true, data: { game, liveMatch } }
}

export async function getGameById(
  gameId: string
): Promise<
  ServiceResult<{
    game: NonNullable<Awaited<ReturnType<typeof prisma.game.findUnique>>>
    liveMatch: ReturnType<typeof matchStore.get>
  }>
> {
  const game = await prisma.game.findUnique({
    where: { id: gameId },
    include: {
      participants: { include: { user: true } },
    },
  })

  if (!game) {
    return err(404, 'Partie introuvable.')
  }

  return {
    ok: true,
    data: { game, liveMatch: matchStore.get(gameId) },
  }
}

export async function updateGame(
  gameId: string,
  body: unknown,
  userId: string | undefined
): Promise<
  ServiceResult<{ match: NonNullable<ReturnType<typeof matchStore.get>> }>
> {
  const parsed = updateGameBodySchema.safeParse(body)
  if (!parsed.success) {
    return err(400, 'Payload invalide.')
  }

  const game = await prisma.game.findUnique({ where: { id: gameId } })
  if (!game) {
    return err(404, 'Partie introuvable.')
  }

  const { action, side } = parsed.data
  let liveMatch: MatchRuntimeState | null | undefined = matchStore.get(gameId)

  if (action === 'join') {
    if (!userId || !side) {
      return err(401, 'Connexion requise pour rejoindre une partie.')
    }

    liveMatch = matchStore.join(gameId, side as RuntimeSide, userId)
    if (!liveMatch) {
      return err(400, 'Impossible de rejoindre cette partie.')
    }

    const joinUpdate = await prisma.gameParticipant.updateMany({
      where: {
        gameId,
        side: side === 'left' ? PlayerSide.LEFT : PlayerSide.RIGHT,
        userId: null,
      },
      data: { userId },
    })
    if (joinUpdate.count === 0) {
      matchStore.revertJoin(gameId, side as RuntimeSide)
      return err(409, 'Impossible de rejoindre ce côté (déjà pris ou partie pleine).')
    }

    await prisma.game.update({
      where: { id: gameId },
      data: { status: GameStatus.PLAYING },
    })
  }

  if (action === 'input') {
    if (!userId || !side) {
      return err(401, 'Connexion requise.')
    }
    if (!liveMatch) {
      return err(404, 'Match live introuvable.')
    }
    if (liveMatch[side].kind !== 'human') {
      return err(403, 'Ce côté est contrôlé par une IA.')
    }
    if (liveMatch[side].userId !== userId) {
      return err(403, 'Vous ne contrôlez pas ce côté.')
    }

    liveMatch = matchStore.applyInput(gameId, side as RuntimeSide, {
      up: Boolean(parsed.data.up),
      down: Boolean(parsed.data.down),
    })
  }

  if (action === 'finish') {
    if (!liveMatch) {
      return err(404, 'Match live introuvable.')
    }
    if (liveMatch.status !== 'finished') {
      return err(400, 'La partie n’est pas terminée côté serveur.')
    }

    await persistFinishedMatch(liveMatch)
  }

  if (!liveMatch) {
    return err(404, 'Match live introuvable.')
  }

  if (action !== 'finish' || liveMatch.status !== 'finished') {
    await broadcastMatchUpdate(gameId, { match: liveMatch })
  } else {
    await broadcastMatchUpdate(gameId, { match: liveMatch, finished: true })
  }

  return { ok: true, data: { match: liveMatch } }
}

export async function deleteGame(
  gameId: string
): Promise<ServiceResult<{ message: string }>> {
  const hadStore = matchStore.remove(gameId)
  let hadDb = false
  try {
    await prisma.game.delete({ where: { id: gameId } })
    hadDb = true
  } catch {
    // enregistrement absent ou déjà supprimé
  }

  if (!hadStore && !hadDb) {
    return err(404, 'Partie introuvable.')
  }

  return { ok: true, data: { message: 'Partie supprimée.' } }
}
