import { prisma } from '@/lib/server/prisma'
import { matchStore } from '@/lib/server/game-engine/store'
import { purgeStaleMatches } from '@/lib/server/game-engine/purge-stale'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'
import { listOpenLobbies } from '@/lib/server/games/game-service'
import { listOnlineUsers } from '@/lib/server/presence/store'

const MODE_LABELS: Record<string, string> = {
  'player-vs-player': 'JvJ',
  'player-vs-ai': 'JvIA',
  'ai-vs-ai': 'IAvIA',
  'ai-auto': 'Démo',
}

const AI_LABELS: Record<string, string> = {
  random: 'IA Random',
  chaser: 'IA Chaser',
  predictive: 'IA Predictive',
  perfect: 'IA Perfect',
}

export type ActivityPlaying = {
  id: string
  modeLabel: string
  leftLabel: string
  rightLabel: string
  scoreLeft: number
  scoreRight: number
}

export type ActivityWaiting = {
  id: string
  hostUsername: string | null
  hostUserId: string | null
  createdAt: string
}

export type ActivityOnline = {
  userId: string
  username: string
}

export type LiveActivityPayload = {
  playing: ActivityPlaying[]
  waiting: ActivityWaiting[]
  online: ActivityOnline[]
}

function sideLabel(
  side: MatchRuntimeState['left'],
  usernames: Map<string, string>
): string {
  if (side.kind === 'ai') {
    return AI_LABELS[side.aiType ?? ''] ?? 'IA'
  }
  if (side.userId) {
    return usernames.get(side.userId) ?? 'Joueur'
  }
  return 'En attente'
}

/**
 * Snapshot public : parties live, lobbies ouverts, joueurs connectés.
 * Les démos (ai-auto) sont exclues du panneau et purgées si abandonnées.
 */
export async function getLiveActivity(): Promise<LiveActivityPayload> {
  purgeStaleMatches()

  const liveMatches = matchStore.list()
  const playingLive = liveMatches.filter(
    (m) => m.status === 'playing' && m.mode !== 'ai-auto'
  )

  const userIds = new Set<string>()
  for (const match of playingLive) {
    if (match.left.userId) userIds.add(match.left.userId)
    if (match.right.userId) userIds.add(match.right.userId)
  }

  const users =
    userIds.size > 0
      ? await prisma.user.findMany({
          where: { id: { in: Array.from(userIds) } },
          select: { id: true, username: true },
        })
      : []

  const usernames = new Map(users.map((u) => [u.id, u.username]))

  const playing: ActivityPlaying[] = playingLive.map((match) => ({
    id: match.id,
    modeLabel: MODE_LABELS[match.mode] ?? match.mode,
    leftLabel: sideLabel(match.left, usernames),
    rightLabel: sideLabel(match.right, usernames),
    scoreLeft: match.score.left,
    scoreRight: match.score.right,
  }))

  const lobbiesResult = await listOpenLobbies()
  const waiting: ActivityWaiting[] = lobbiesResult.ok
    ? lobbiesResult.data.lobbies.map((lobby) => ({
        id: lobby.id,
        hostUsername: lobby.hostUsername,
        hostUserId: lobby.hostUserId,
        createdAt: lobby.createdAt.toISOString(),
      }))
    : []

  const online = listOnlineUsers().map((u) => ({
    userId: u.userId,
    username: u.username,
  }))

  return { playing, waiting, online }
}
