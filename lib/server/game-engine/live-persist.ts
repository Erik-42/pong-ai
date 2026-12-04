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

export function stateRev(match: MatchRuntimeState | null | undefined): number {
  return typeof match?.rev === 'number' && Number.isFinite(match.rev)
    ? match.rev
    : 0
}

/**
 * Persist avec compare-and-swap sur `rev`.
 * Retourne false si un état plus récent est déjà en base (ne pas écraser).
 */
export async function saveLiveMatch(match: MatchRuntimeState): Promise<boolean> {
  const nextRev = stateRev(match) + 1
  match.rev = nextRev
  match.updatedAt = Date.now()

  try {
    const updated = await prisma.$executeRawUnsafe(
      `INSERT INTO "GameLiveState" ("gameId", "state", "updatedAt")
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT ("gameId") DO UPDATE SET
         "state" = EXCLUDED."state",
         "updatedAt" = NOW()
       WHERE COALESCE(("GameLiveState"."state"->>'rev')::int, 0) < $3`,
      match.id,
      JSON.stringify(match),
      nextRev
    )
    return Number(updated) > 0
  } catch {
    /* Neon / schéma absent : le chemin mémoire locale reste prioritaire. */
    return false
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
 * Charge l’état le plus récent (DB vs mémoire), le restaure, puis rattrape les ticks.
 */
export async function hydrateLiveMatch(
  gameId: string
): Promise<MatchRuntimeState | null> {
  let row: { state: Prisma.JsonValue } | null = null
  try {
    row = await prisma.gameLiveState.findUnique({
      where: { gameId },
      select: { state: true },
    })
  } catch {
    return matchStore.get(gameId) ?? null
  }

  const dbState = asMatchState(row?.state)
  const mem = matchStore.get(gameId)

  let base: MatchRuntimeState | null = null
  if (dbState && mem) {
    if (stateRev(dbState) !== stateRev(mem)) {
      base = stateRev(dbState) > stateRev(mem) ? dbState : mem
    } else {
      base = dbState.updatedAt >= mem.updatedAt ? dbState : mem
    }
  } else {
    base = dbState ?? mem ?? null
  }

  if (!base) {
    return null
  }

  const keepMem =
    Boolean(mem) &&
    (stateRev(mem) > stateRev(base) ||
      (stateRev(mem) === stateRev(base) &&
        (mem?.updatedAt ?? 0) >= base.updatedAt))

  if (!keepMem) {
    matchStore.restore(base)
  }

  const current = matchStore.get(gameId) ?? base
  catchUpTicks(gameId, current.updatedAt)
  return matchStore.get(gameId) ?? current
}

/** Rattrapage paresseux : N ticks pour combler le trou depuis la dernière maj. */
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
