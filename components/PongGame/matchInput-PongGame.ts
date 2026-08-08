import type { MatchRuntimeState } from '@/lib/server/game-engine/types'

export type MatchKeys = {
  w: boolean
  s: boolean
  up: boolean
  down: boolean
}

export function resolveHumanSide(
  live: MatchRuntimeState | null,
  uid?: string | null
): 'left' | 'right' | null {
  if (!live) {
    return null
  }

  if (uid) {
    if (live.left.kind === 'human' && live.left.userId === uid) {
      return 'left'
    }
    if (live.right.kind === 'human' && live.right.userId === uid) {
      return 'right'
    }
  }

  const leftHuman = live.left.kind === 'human'
  const rightHuman = live.right.kind === 'human'
  if (leftHuman && !rightHuman) {
    return 'left'
  }
  if (rightHuman && !leftHuman) {
    return 'right'
  }

  return null
}

/** Solo humain : W/S et flèches contrôlent la même raquette. */
export function readInputForSide(
  side: 'left' | 'right',
  keys: MatchKeys,
  soloHuman: boolean
) {
  if (soloHuman) {
    return {
      up: keys.w || keys.up,
      down: keys.s || keys.down,
    }
  }
  if (side === 'left') {
    return { up: keys.w, down: keys.s }
  }
  return { up: keys.up, down: keys.down }
}

export function applyKeyEvent(
  keys: MatchKeys,
  e: KeyboardEvent,
  pressed: boolean
) {
  const code = e.code
  const key = e.key.toLowerCase()

  if (code === 'KeyW' || key === 'w' || key === 'z') {
    keys.w = pressed
    return true
  }
  if (code === 'KeyS' || key === 's') {
    keys.s = pressed
    return true
  }
  if (code === 'ArrowUp' || key === 'arrowup') {
    keys.up = pressed
    return true
  }
  if (code === 'ArrowDown' || key === 'arrowdown') {
    keys.down = pressed
    return true
  }
  return false
}

/**
 * Applique un appui tactile haut/bas sur les flags clavier
 * (même mapping que readInputForSide).
 */
export function applyTouchDirection(
  keys: MatchKeys,
  direction: 'up' | 'down',
  pressed: boolean,
  side: 'left' | 'right',
  soloHuman: boolean
) {
  if (soloHuman) {
    if (direction === 'up') {
      keys.w = pressed
      keys.up = pressed
    } else {
      keys.s = pressed
      keys.down = pressed
    }
    return
  }
  if (side === 'left') {
    if (direction === 'up') {
      keys.w = pressed
    } else {
      keys.s = pressed
    }
    return
  }
  if (direction === 'up') {
    keys.up = pressed
  } else {
    keys.down = pressed
  }
}
