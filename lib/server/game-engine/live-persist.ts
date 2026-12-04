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

export function stateSimTicks(
  match: MatchRuntimeState | null | undefined
): number {
  return typeof match?.simTicks === 'number' && Number.isFinite(match.simTicks)
    ? match.simTicks
    : 0
}

/**
 * Persist avec CAS : un état moins avancé (simTicks) ne peut pas écraser un plus avancé.
 * À simTicks égal, `rev` départage (inputs raquette / prepReady).
 */
export async function saveLiveMatch(match: MatchRuntimeState): Promise<boolean> {
  const nextRev = stateRev(match) + 1
  match.rev = nextRev
  match.updatedAt = Date.now()
  const simTicks = stateSimTicks(match)

  try {
    const updated = await prisma.$executeRawUnsafe(
      `INSERT INTO "GameLiveState" ("gameId", "state", "updatedAt")
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT ("gameId") DO UPDATE SET
         "state" = EXCLUDED."state",
         "updatedAt" = NOW()
       WHERE
         COALESCE(("GameLiveState"."state"->>'simTicks')::int, 0) < $3
         OR (
           COALESCE(("GameLiveState"."state"->>'simTicks')::int, 0) = $3
           AND COALESCE(("GameLiveState"."state"->>'rev')::int, 0) < $4
         )`,
      match.id,
      JSON.stringify(match),
      simTicks,
      nextRev
    )
    return Number(updated) > 0
  } catch {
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

function isServerlessRuntime() {
  return process.env.VERCEL === '1' || process.env.MATCH_LIVE_DB === '1'
}

/**
 * Charge l’état le plus avancé (DB vs mémoire), restaure, rattrape les ticks.
 * Sur Vercel : la DB gagne toujours si elle a un simTicks >= mémoire.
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
  const serverless = isServerlessRuntime()

  let base: MatchRuntimeState | null = null
  if (dbState && mem) {
    const dbTicks = stateSimTicks(dbState)
    const memTicks = stateSimTicks(mem)
    if (serverless) {
      // Serverless : préférer la DB sauf si la mémoire a strictement plus de ticks
      // (catch-up local pas encore persisté).
      if (memTicks > dbTicks) {
        base = mem
      } else if (dbTicks > memTicks) {
        base = dbState
      } else if (stateRev(dbState) >= stateRev(mem)) {
        base = dbState
      } else {
        base = mem
      }
    } else if (dbTicks !== memTicks) {
      base = dbTicks > memTicks ? dbState : mem
    } else if (stateRev(dbState) !== stateRev(mem)) {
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
    stateSimTicks(mem) >= stateSimTicks(base) &&
    stateRev(mem) >= stateRev(base) &&
    (mem?.updatedAt ?? 0) >= base.updatedAt &&
    !serverless

  if (!keepMem && base !== mem) {
    matchStore.restore(structuredClone(base))
  } else if (!mem) {
    matchStore.restore(structuredClone(base))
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
