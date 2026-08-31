import { prisma } from '@/lib/server/prisma'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'

const filling = new Set<string>()

function missingUserIds(match: MatchRuntimeState): string[] {
  const ids: string[] = []
  for (const side of ['left', 'right'] as const) {
    const slot = match[side]
    if (slot.kind === 'human' && slot.userId && !slot.username) {
      ids.push(slot.userId)
    }
  }
  return ids
}

/**
 * Complète les usernames manquants sur un match live (une fois par partie).
 * Utile après HMR ou si la création n’a pas pu résoudre le pseudo.
 */
export function ensureMatchUsernames(match: MatchRuntimeState): void {
  const ids = missingUserIds(match)
  if (ids.length === 0 || filling.has(match.id)) {
    return
  }
  filling.add(match.id)
  void prisma.user
    .findMany({
      where: { id: { in: ids } },
      select: { id: true, username: true },
    })
    .then((users) => {
      const byId = new Map(users.map((u) => [u.id, u.username]))
      for (const side of ['left', 'right'] as const) {
        const slot = match[side]
        if (slot.kind === 'human' && slot.userId && !slot.username) {
          const name = byId.get(slot.userId)
          if (name) {
            slot.username = name
            match.updatedAt = Date.now()
          }
        }
      }
    })
    .finally(() => {
      filling.delete(match.id)
    })
}
