import {
  AiType,
  GameMode,
  GameStatus,
  PlayerSide,
} from '@prisma/client'
import { randomUUID } from 'crypto'
import { prisma } from '@/lib/server/prisma'
import { matchStore } from '@/lib/server/game-engine/store'
import { ensureMatchUsernames } from '@/lib/server/games/ensure-usernames'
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
import { armMatchCountdown, refreshCountdownRemaining } from '@/lib/server/game-engine/countdown'
import { isAdminUserId } from '@/lib/server/admin/is-admin'
import {
  clearEphemeralMatch,
  isEphemeralMatch,
  markEphemeralMatch,
} from '@/lib/server/admin/ephemeral-match'
import {
  deleteLiveMatch,
  hydrateLiveMatch,
  saveLiveMatch,
} from '@/lib/server/game-engine/live-persist'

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

export type OpenLobbySummary = {
  id: string
  hostUsername: string | null
  hostUserId: string | null
  createdAt: Date
  sharePath: string
}

const userPublicSelect = { id: true, username: true } as const

function isParticipant(
  live: MatchRuntimeState | null | undefined,
  userId: string
) {
  if (!live) {
    return false
  }
  return live.left.userId === userId || live.right.userId === userId
}

function isAiOnlyMatch(live: MatchRuntimeState | null | undefined) {
  if (!live) {
    return false
  }
  return live.left.kind === 'ai' && live.right.kind === 'ai'
}

/** Liste des lobbies PvP ouverts (auth requise côté route). */
export async function listOpenLobbies(): Promise<
  ServiceResult<{ lobbies: OpenLobbySummary[] }>
> {
  const games = await prisma.game.findMany({
    where: {
      status: GameStatus.WAITING,
      mode: GameMode.PLAYER_VS_PLAYER,
    },
    take: 50,
    orderBy: { createdAt: 'desc' },
    include: {
      participants: {
        include: { user: { select: userPublicSelect } },
      },
    },
  })

  const lobbies: OpenLobbySummary[] = games.flatMap((game) => {
    const live = matchStore.get(game.id)
    if (!live || live.status !== 'waiting') {
      return []
    }
    const leftFree = live.left.kind === 'human' && !live.left.userId
    const rightFree = live.right.kind === 'human' && !live.right.userId
    // Une place libre exactement
    if (leftFree === rightFree) {
      return []
    }
    const hostSide = leftFree ? 'right' : 'left'
    const hostFromDb = game.participants.find(
      (p) => p.side === (hostSide === 'left' ? PlayerSide.LEFT : PlayerSide.RIGHT)
    )
    return [
      {
        id: game.id,
        hostUsername: hostFromDb?.user?.username ?? null,
        hostUserId: hostFromDb?.userId ?? live[hostSide].userId ?? null,
        createdAt: game.createdAt,
        sharePath: `/?gameId=${game.id}`,
      },
    ]
  })

  return { ok: true, data: { lobbies } }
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

  const { mode, player1AI, player2AI, creatorSide } = parsed.data

  // Mapping côtés : pour PvAI/PvP le créateur choisit sa raquette.
  let leftKind: 'human' | 'ai'
  let rightKind: 'human' | 'ai'
  let leftAi: typeof player1AI | undefined
  let rightAi: typeof player2AI | undefined
  let leftUserId: string | undefined
  let rightUserId: string | undefined

  if (mode === 'player-vs-ai') {
    const opponentAi =
      player1AI !== 'player'
        ? player1AI
        : player2AI !== 'player'
          ? player2AI
          : 'chaser'
    if (!userId) {
      return err(401, 'Connexion requise pour ce mode de jeu.')
    }
    if (creatorSide === 'right') {
      leftKind = 'ai'
      rightKind = 'human'
      leftAi = opponentAi
      rightAi = undefined
      leftUserId = undefined
      rightUserId = userId
    } else {
      leftKind = 'human'
      rightKind = 'ai'
      leftAi = undefined
      rightAi = opponentAi
      leftUserId = userId
      rightUserId = undefined
    }
  } else if (mode === 'player-vs-player') {
    if (!userId) {
      return err(401, 'Connexion requise pour ce mode de jeu.')
    }
    leftKind = 'human'
    rightKind = 'human'
    leftAi = undefined
    rightAi = undefined
    if (creatorSide === 'right') {
      leftUserId = undefined
      rightUserId = userId
    } else {
      leftUserId = userId
      rightUserId = undefined
    }
  } else {
    // ai-vs-ai / ai-auto
    leftKind = player1AI === 'player' ? 'human' : 'ai'
    rightKind = player2AI === 'player' ? 'human' : 'ai'
    leftAi = leftKind === 'ai' ? player1AI : undefined
    rightAi = rightKind === 'ai' ? player2AI : undefined
    leftUserId = leftKind === 'human' ? userId : undefined
    rightUserId = rightKind === 'human' ? userId : undefined
    if ((leftKind === 'human' || rightKind === 'human') && !userId) {
      return err(401, 'Connexion requise pour ce mode de jeu.')
    }
  }

  const leftIsAi = leftKind === 'ai'
  const rightIsAi = rightKind === 'ai'

  // Anti-DoS : plafond de démos IA anonymes simultanées (landing).
  if (!userId && leftIsAi && rightIsAi) {
    const aiLive = matchStore
      .list()
      .filter(
        (m) =>
          m.left.kind === 'ai' &&
          m.right.kind === 'ai' &&
          m.status !== 'finished'
      )
    if (aiLive.length >= 25) {
      return err(503, 'Trop de parties démo en cours. Réessaie dans un instant.')
    }
  }

  const userIds = [leftUserId, rightUserId].filter(
    (id): id is string => Boolean(id)
  )
  const users =
    userIds.length > 0
      ? await prisma.user.findMany({
          where: { id: { in: userIds } },
          select: userPublicSelect,
        })
      : []
  const nameById = new Map(users.map((u) => [u.id, u.username]))

  const adminCreator = userId ? await isAdminUserId(userId) : false

  // Compte admin : partie fantôme (mémoire seule, invisible dans les stats).
  if (adminCreator) {
    const id = randomUUID()
    markEphemeralMatch(id)
    const liveMatch = matchStore.create({
      id,
      mode,
      leftKind,
      rightKind,
      leftAiType:
        leftIsAi && leftAi && leftAi !== 'player'
          ? (leftAi as 'random' | 'chaser' | 'predictive' | 'perfect')
          : undefined,
      rightAiType:
        rightIsAi && rightAi && rightAi !== 'player'
          ? (rightAi as 'random' | 'chaser' | 'predictive' | 'perfect')
          : undefined,
      leftUserId,
      rightUserId,
      leftUsername: leftUserId ? nameById.get(leftUserId) : undefined,
      rightUsername: rightUserId ? nameById.get(rightUserId) : undefined,
    })
    await saveLiveMatch(liveMatch)
    const stubGame = {
      id,
      mode: modeMap[mode],
      status:
        mode === 'player-vs-player' ? GameStatus.WAITING : GameStatus.PLAYING,
      winnerUserId: null,
      winnerAi: null,
      scoreLeft: 0,
      scoreRight: 0,
      durationMs: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      finishedAt: null,
      participants: [],
    } as Awaited<ReturnType<typeof prisma.game.create>>
    return { ok: true, data: { game: stubGame, liveMatch } }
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
            aiType:
              leftIsAi && leftAi && leftAi !== 'player'
                ? aiMap[leftAi as keyof typeof aiMap]
                : null,
          },
          {
            side: PlayerSide.RIGHT,
            userId: rightIsAi ? null : rightUserId ?? null,
            aiType:
              rightIsAi && rightAi && rightAi !== 'player'
                ? aiMap[rightAi as keyof typeof aiMap]
                : null,
          },
        ],
      },
    },
    include: { participants: true },
  })

  const liveMatch = matchStore.create({
    id: game.id,
    mode,
    leftKind,
    rightKind,
    leftAiType:
      leftIsAi && leftAi && leftAi !== 'player'
        ? (leftAi as 'random' | 'chaser' | 'predictive' | 'perfect')
        : undefined,
    rightAiType:
      rightIsAi && rightAi && rightAi !== 'player'
        ? (rightAi as 'random' | 'chaser' | 'predictive' | 'perfect')
        : undefined,
    leftUserId,
    rightUserId,
    leftUsername: leftUserId ? nameById.get(leftUserId) : undefined,
    rightUsername: rightUserId ? nameById.get(rightUserId) : undefined,
  })
  await saveLiveMatch(liveMatch)

  return { ok: true, data: { game, liveMatch } }
}

export async function getGameById(
  gameId: string
): Promise<
  ServiceResult<{
    game: Awaited<ReturnType<typeof prisma.game.findUnique>>
    liveMatch: ReturnType<typeof matchStore.get>
  }>
> {
  // Toujours réconcilier DB ↔ mémoire (évite qu’un vieux snapshot écrase le score).
  let liveMatch = await hydrateLiveMatch(gameId)
  if (liveMatch) {
    liveMatch.lastSpectatorAt = Date.now()
    armMatchCountdown(liveMatch)
    refreshCountdownRemaining(liveMatch)
    ensureMatchUsernames(liveMatch)
    const saved = await saveLiveMatch(liveMatch)
    if (!saved) {
      // Une autre lambda a avancé : renvoyer son état, ne pas écraser.
      liveMatch = (await hydrateLiveMatch(gameId)) ?? liveMatch
    }
    return {
      ok: true,
      data: { game: null, liveMatch },
    }
  }

  const game = await prisma.game.findUnique({
    where: { id: gameId },
    include: {
      participants: {
        include: { user: { select: userPublicSelect } },
      },
    },
  })

  if (!game) {
    return err(404, 'Partie introuvable.')
  }

  return {
    ok: true,
    data: { game, liveMatch: undefined },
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

  const ephemeral = isEphemeralMatch(gameId)
  let liveMatch: MatchRuntimeState | null | undefined =
    await hydrateLiveMatch(gameId)
  const game = ephemeral
    ? null
    : await prisma.game.findUnique({ where: { id: gameId } })

  if (!liveMatch && !game) {
    return err(404, 'Partie introuvable.')
  }

  const { action, side } = parsed.data

  if (action === 'join') {
    if (!userId) {
      return err(401, 'Connexion requise pour rejoindre une partie.')
    }

    if (!liveMatch) {
      return err(404, 'Match live introuvable (serveur redémarré ?). Recrée une partie.')
    }

    if (
      liveMatch.left.userId === userId ||
      liveMatch.right.userId === userId
    ) {
      // Déjà dans la partie (ex. hôte qui rouvre le lien) : renvoyer l’état courant.
      return { ok: true, data: { match: liveMatch } }
    }

    const joinSide: RuntimeSide | null = side
      ? (side as RuntimeSide)
      : !liveMatch.right.userId && liveMatch.right.kind === 'human'
        ? 'right'
        : !liveMatch.left.userId && liveMatch.left.kind === 'human'
          ? 'left'
          : null

    if (!joinSide) {
      return err(409, 'Aucun siège libre dans cette partie.')
    }

    const joiner = await prisma.user.findUnique({
      where: { id: userId },
      select: userPublicSelect,
    })

    liveMatch = matchStore.join(
      gameId,
      joinSide,
      userId,
      joiner?.username
    )
    if (!liveMatch) {
      return err(400, 'Impossible de rejoindre cette partie.')
    }

    if (!ephemeral) {
      const joinUpdate = await prisma.gameParticipant.updateMany({
        where: {
          gameId,
          side: joinSide === 'left' ? PlayerSide.LEFT : PlayerSide.RIGHT,
          userId: null,
        },
        data: { userId },
      })
      if (joinUpdate.count === 0) {
        matchStore.revertJoin(gameId, joinSide)
        return err(
          409,
          'Impossible de rejoindre ce côté (déjà pris ou partie pleine).'
        )
      }

      if (liveMatch.status === 'playing') {
        await prisma.game.update({
          where: { id: gameId },
          data: { status: GameStatus.PLAYING },
        })
      }
    }
    await saveLiveMatch(liveMatch)
  }

  if (action === 'input') {
    if (!userId || !side) {
      return err(401, 'Connexion requise.')
    }

    // Retry : hydrate → apply → CAS save (évite reset score/balle par snapshot stale).
    let applied: MatchRuntimeState | null = null
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const base = await hydrateLiveMatch(gameId)
      if (!base) {
        return err(404, 'Match live introuvable.')
      }
      if (base[side].kind !== 'human') {
        return err(403, 'Ce côté est contrôlé par une IA.')
      }
      if (base[side].userId !== userId) {
        return err(403, 'Vous ne contrôlez pas ce côté.')
      }

      applied = matchStore.applyInput(gameId, side as RuntimeSide, {
        up: Boolean(parsed.data.up),
        down: Boolean(parsed.data.down),
        paddleY: parsed.data.paddleY,
      })
      if (!applied) {
        return err(404, 'Match live introuvable.')
      }
      if (await saveLiveMatch(applied)) {
        liveMatch = applied
        break
      }
      applied = null
    }
    if (!applied) {
      liveMatch = (await hydrateLiveMatch(gameId)) ?? liveMatch
      if (!liveMatch) {
        return err(404, 'Match live introuvable.')
      }
    }
  }

  if (action === 'finish') {
    if (!liveMatch) {
      return err(404, 'Match live introuvable.')
    }
    if (liveMatch.status !== 'finished') {
      return err(400, 'La partie n’est pas terminée côté serveur.')
    }
    if (!isAiOnlyMatch(liveMatch)) {
      if (!userId) {
        return err(401, 'Connexion requise pour finaliser la partie.')
      }
      if (!isParticipant(liveMatch, userId)) {
        return err(403, 'Seul un participant peut finaliser cette partie.')
      }
    }

    await persistFinishedMatch(liveMatch)
    await deleteLiveMatch(gameId)
  }

  if (!liveMatch) {
    return err(404, 'Match live introuvable.')
  }

  // Les inputs sont appliqués ~20×/s : ne pas await Pusher ici (ça bloque
  // l’event loop et fige le ticker → balle gelée puis téléportation).
  // Le ticker diffuse déjà ~30 fps ; join/finish restent diffusés.
  if (action === 'input') {
    return { ok: true, data: { match: liveMatch } }
  }

  if (action !== 'finish' || liveMatch.status !== 'finished') {
    await broadcastMatchUpdate(gameId, { match: liveMatch })
  } else {
    await broadcastMatchUpdate(gameId, { match: liveMatch, finished: true })
  }

  return { ok: true, data: { match: liveMatch } }
}

export async function deleteGame(
  gameId: string,
  userId: string | undefined
): Promise<ServiceResult<{ message: string }>> {
  const live = matchStore.get(gameId)
  const game = await prisma.game.findUnique({
    where: { id: gameId },
    include: { participants: true },
  })

  if (!live && !game) {
    return err(404, 'Partie introuvable.')
  }

  const aiOnly =
    isAiOnlyMatch(live) ||
    (game?.mode === GameMode.AI_AUTO || game?.mode === GameMode.AI_VS_AI)

  if (!aiOnly) {
    if (!userId) {
      return err(401, 'Connexion requise pour supprimer une partie.')
    }
    const inLive = isParticipant(live, userId)
    const inDb = game?.participants.some((p) => p.userId === userId) ?? false
    if (!inLive && !inDb) {
      return err(403, 'Seul un participant peut supprimer cette partie.')
    }
  }

  const ephemeral = isEphemeralMatch(gameId)
  matchStore.remove(gameId)
  clearEphemeralMatch(gameId)
  await deleteLiveMatch(gameId)
  if (!ephemeral) {
    try {
      await prisma.game.delete({ where: { id: gameId } })
    } catch {
      // déjà absent en base
    }
  }

  return { ok: true, data: { message: 'Partie supprimée.' } }
}
