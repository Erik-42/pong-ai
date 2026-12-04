import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/server/prisma'
import { matchStore } from '@/lib/server/game-engine/store'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'

const TICK_MS = Math.floor(1000 / 60)
/** Plafond de rattrapage par requête (évite les spikes CPU cold start). */
const MAX_CATCH_UP_TICKS = 90

function asMatchState(value: unknown): MatchRuntimeState | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const state = value as MatchRuntimeState
  if (typeof state.id !== 'string' || !state.ball || !state.paddles) {
    return null
  }
  return state
}

/** Persiste le snapshot live (best-effort). */
export async function saveLiveMatch(match: MatchRuntimeState): Promise<void> {
  try {
    await prisma.gameLiveState.upsert({
      where: { gameId: match.id },
      create: {
        gameId: match.id,
        state: match as unknown as Prisma.InputJsonValue,
      },
      update: {
        state: match as unknown as Prisma.InputJsonValue,
      },
    })
  } catch {
    /* Neon / schéma absent : le chemin mémoire locale reste prioritaire. */
  }
}

export async function deleteLiveMatch(gameId: string): Promise<void> {
  try {
    await prisma.gameLiveState.delete({ where: { gameId } }).catch(() => {
      /* déjà absent */
    })
  } catch {
    /* ignore */
  }
}

/**
 * Charge un match depuis Postgres et le réinjecte dans le store local.
 * Avance la physique selon le temps écoulé (indispensable en serverless).
 */
export async function hydrateLiveMatch(
  gameId: string
): Promise<MatchRuntimeState | null> {
  const cached = matchStore.get(gameId)
  if (cached) {
    return cached
  }

  let row: { state: Prisma.JsonValue; updatedAt: Date } | null = null
  try {
    row = await prisma.gameLiveState.findUnique({ where: { gameId } })
  } catch {
    return null
  }
  if (!row) {
    return null
  }

  const state = asMatchState(row.state)
  if (!state) {
    return null
  }

  matchStore.restore(state)
  catchUpTicks(gameId, row.updatedAt.getTime())
  return matchStore.get(gameId) ?? state
}

/** Rattrapage paresseux : N ticks pour combler le trou depuis la dernière persist. */
export function catchUpTicks(gameId: string, lastUpdatedAtMs: number): void {
  const elapsed = Date.now() - lastUpdatedAtMs
  if (elapsed < TICK_MS) {
    return
  }
  const ticks = Math.min(MAX_CATCH_UP_TICKS, Math.floor(elapsed / TICK_MS))
  for (let i = 0; i < ticks; i += 1) {
    const live = matchStore.tick(gameId)
    if (!live || live.status === 'finished') {
      break
    }
  }
}
