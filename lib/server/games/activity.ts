import { prisma } from '@/lib/server/prisma'
import { matchStore } from '@/lib/server/game-engine/store'
import { purgeStaleMatches } from '@/lib/server/game-engine/purge-stale'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'
import { listOpenLobbies } from '@/lib/server/games/game-service'
import { listOnlineUsers } from '@/lib/server/presence/store'
import { getAdminUserIds } from '@/lib/server/admin/is-admin'
import { isEphemeralMatch } from '@/lib/server/admin/ephemeral-match'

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
  /** Clé d’affichage uniquement — pas un id de partie utilisable. */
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
 * Snapshot activité live.
 * - Les id de parties « en cours » ne sont pas exposés (anti-énumération / anti-triche).
 * - Les lobbies (id) et la présence détaillée exigent un viewer authentifié.
 */
export async function getLiveActivity(
  viewerUserId?: string | null
): Promise<LiveActivityPayload> {
  purgeStaleMatches()

  const adminIds = await getAdminUserIds()

  const liveMatches = matchStore.list()
  const playingLive = liveMatches.filter(
    (m) =>
      m.status === 'playing' &&
      m.mode !== 'ai-auto' &&
      !isEphemeralMatch(m.id) &&
      !(m.left.userId && adminIds.has(m.left.userId)) &&
      !(m.right.userId && adminIds.has(m.right.userId))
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

  // Id opaque d’affichage (pas le CUID de partie).
  const playing: ActivityPlaying[] = playingLive.map((match, index) => ({
    id: `p-${index}-${match.mode}-${match.score.left}-${match.score.right}`,
    modeLabel: MODE_LABELS[match.mode] ?? match.mode,
    leftLabel: sideLabel(match.left, usernames),
    rightLabel: sideLabel(match.right, usernames),
    scoreLeft: match.score.left,
    scoreRight: match.score.right,
  }))

  let waiting: ActivityWaiting[] = []
  if (viewerUserId) {
    const lobbiesResult = await listOpenLobbies()
    waiting = lobbiesResult.ok
      ? lobbiesResult.data.lobbies
          .filter(
            (lobby) => !lobby.hostUserId || !adminIds.has(lobby.hostUserId)
          )
          .map((lobby) => ({
            id: lobby.id,
            hostUsername: lobby.hostUsername,
            hostUserId: lobby.hostUserId,
            createdAt: lobby.createdAt.toISOString(),
          }))
      : []
  }

  const online = viewerUserId
    ? listOnlineUsers()
        .filter((u) => !adminIds.has(u.userId))
        .map((u) => ({
          userId: u.userId,
          username: u.username,
        }))
    : []

  return { playing, waiting, online }
}
