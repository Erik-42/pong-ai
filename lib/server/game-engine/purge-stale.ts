import { matchStore } from '@/lib/server/game-engine/store'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'
import { prisma } from '@/lib/server/prisma'

const FINISHED_TTL_MS = 12_000
const DEMO_IDLE_MS = 12_000
const AI_MATCH_IDLE_MS = 25_000
const PVIA_IDLE_MS = 45_000
const PVP_WAITING_TTL_MS = 10 * 60_000

function isAiOnly(match: MatchRuntimeState) {
  return match.left.kind === 'ai' && match.right.kind === 'ai'
}

/**
 * Retire du store les parties terminées / démos abandonnées / lobbies périmés.
 * Sans ça, le ticker garde les démos « playing » indéfiniment.
 */
export function purgeStaleMatches(now = Date.now()): number {
  let removed = 0
  for (const match of matchStore.list()) {
    const idleFor = now - (match.lastSpectatorAt ?? match.startedAt)

    let drop = false
    if (match.status === 'finished') {
      drop = now - match.updatedAt > FINISHED_TTL_MS
    } else if (match.mode === 'ai-auto') {
      drop = idleFor > DEMO_IDLE_MS
    } else if (match.mode === 'ai-vs-ai' || isAiOnly(match)) {
      drop = idleFor > AI_MATCH_IDLE_MS
    } else if (match.mode === 'player-vs-ai') {
      drop = idleFor > PVIA_IDLE_MS
    } else if (
      match.mode === 'player-vs-player' &&
      match.status === 'waiting'
    ) {
      drop = now - match.startedAt > PVP_WAITING_TTL_MS
    }

    if (!drop) {
      continue
    }

    matchStore.remove(match.id)
    removed += 1

    // Démos / parties IA non terminées : nettoyer aussi la ligne DB orpheline
    if (match.status !== 'finished' && match.mode !== 'player-vs-player') {
      void prisma.game
        .delete({ where: { id: match.id } })
        .catch(() => null)
    }
  }
  return removed
}
