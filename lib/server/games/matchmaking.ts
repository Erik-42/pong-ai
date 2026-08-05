/**
 * File d’attente PvP en mémoire (1 process Node).
 * Voir docs/redis-store.md pour multi-instances.
 */

import { createGame, updateGame } from '@/lib/server/games/game-service'

export type MatchmakingStatus =
  | { state: 'idle' }
  | { state: 'queued'; position: number; waitingMs: number }
  | { state: 'matched'; gameId: string }

type QueueEntry = {
  userId: string
  joinedAt: number
}

const queue: QueueEntry[] = []
/** Résultat en attente de lecture côté client. */
const matched = new Map<string, { gameId: string; at: number }>()

function purgeStaleMatches(now = Date.now()) {
  for (const [uid, info] of matched) {
    if (now - info.at > 120_000) {
      matched.delete(uid)
    }
  }
}

export function getMatchmakingStatus(userId: string): MatchmakingStatus {
  purgeStaleMatches()
  const hit = matched.get(userId)
  if (hit) {
    return { state: 'matched', gameId: hit.gameId }
  }
  const idx = queue.findIndex((e) => e.userId === userId)
  if (idx === -1) {
    return { state: 'idle' }
  }
  return {
    state: 'queued',
    position: idx + 1,
    waitingMs: Date.now() - queue[idx].joinedAt,
  }
}

export function leaveMatchmaking(userId: string): MatchmakingStatus {
  const i = queue.findIndex((e) => e.userId === userId)
  if (i !== -1) {
    queue.splice(i, 1)
  }
  matched.delete(userId)
  return { state: 'idle' }
}

export async function joinMatchmaking(
  userId: string
): Promise<MatchmakingStatus> {
  purgeStaleMatches()

  const already = matched.get(userId)
  if (already) {
    return { state: 'matched', gameId: already.gameId }
  }

  if (queue.some((e) => e.userId === userId)) {
    return getMatchmakingStatus(userId)
  }

  let partner: QueueEntry | undefined
  while (queue.length > 0) {
    const candidate = queue.shift()!
    if (candidate.userId !== userId) {
      partner = candidate
      break
    }
  }

  if (!partner) {
    queue.push({ userId, joinedAt: Date.now() })
    return getMatchmakingStatus(userId)
  }

  const created = await createGame(
    {
      mode: 'player-vs-player',
      player1AI: 'player',
      player2AI: 'player',
    },
    partner.userId
  )

  if (!created.ok) {
    // Remettre les deux en file
    queue.unshift(partner)
    queue.push({ userId, joinedAt: Date.now() })
    return getMatchmakingStatus(userId)
  }

  const gameId = created.data.game.id
  const joined = await updateGame(
    gameId,
    { action: 'join', side: 'right' },
    userId
  )

  if (!joined.ok) {
    queue.unshift(partner)
    queue.push({ userId, joinedAt: Date.now() })
    return getMatchmakingStatus(userId)
  }

  const at = Date.now()
  matched.set(partner.userId, { gameId, at })
  matched.set(userId, { gameId, at })

  return { state: 'matched', gameId }
}

/** Accusé de lecture : le client a ouvert le match. */
export function ackMatchmaking(userId: string) {
  matched.delete(userId)
}
