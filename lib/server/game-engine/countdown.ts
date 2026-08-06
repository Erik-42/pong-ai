import { MATCH_COUNTDOWN_MS } from '@/lib/game-pace'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'

function syncCountdownRemaining(match: MatchRuntimeState, now = Date.now()) {
  if (
    match.prepReady &&
    match.startsAt !== undefined &&
    now < match.startsAt
  ) {
    match.countdownRemainingMs = Math.max(0, match.startsAt - now)
  } else {
    match.countdownRemainingMs = 0
  }
}

/**
 * Arme un compte à rebours **complet** à la 1ʳᵉ synchro client.
 * Toujours 3 s fraîches pour que le joueur voie 3-2-1 en entier.
 */
export function armMatchCountdown(match: MatchRuntimeState): void {
  if (match.status !== 'playing') {
    return
  }
  if (match.score.left !== 0 || match.score.right !== 0) {
    return
  }
  if (match.prepReady) {
    syncCountdownRemaining(match)
    return
  }

  const now = Date.now()
  match.startsAt = now + MATCH_COUNTDOWN_MS
  match.prepReady = true
  match.updatedAt = now
  syncCountdownRemaining(match, now)
}

/** Démarre un compte à rebours frais (ex. 2ᵉ joueur a rejoint). */
export function startMatchCountdown(match: MatchRuntimeState): void {
  const now = Date.now()
  match.startsAt = now + MATCH_COUNTDOWN_MS
  match.prepReady = true
  match.updatedAt = now
  syncCountdownRemaining(match, now)
}

export function refreshCountdownRemaining(match: MatchRuntimeState): void {
  syncCountdownRemaining(match)
}

export function isMatchCountdownPending(
  match: Pick<MatchRuntimeState, 'prepReady' | 'startsAt'>,
  now = Date.now()
): boolean {
  if (!match.prepReady) {
    return true
  }
  return match.startsAt !== undefined && now < match.startsAt
}
