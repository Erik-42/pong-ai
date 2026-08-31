import { COURT_PAD_Y } from '@/lib/court-layout'
import { PADDLE_BASE_HEIGHT, RALLY_PACE } from '@/lib/game-pace'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'

const BASE_MAX_BALL_VY = 5.5

export function getMaxBallVy(paceLevel: number): number {
  return BASE_MAX_BALL_VY * RALLY_PACE.ballSpeedMultiplier ** paceLevel
}

export function minPaddleHeight(): number {
  return PADDLE_BASE_HEIGHT * RALLY_PACE.minPaddleHeightRatio
}

export function clampBallVy(vy: number, paceLevel: number): number {
  const max = getMaxBallVy(paceLevel)
  if (vy > max) {
    return max
  }
  if (vy < -max) {
    return -max
  }
  return vy
}

function resizePaddles(state: MatchRuntimeState, newHeight: number): void {
  ;(['left', 'right'] as const).forEach((side) => {
    const paddle = state.paddles[side]
    const center = paddle.y + paddle.height / 2
    paddle.height = newHeight
    paddle.y = Math.max(
      COURT_PAD_Y,
      Math.min(state.height - newHeight - COURT_PAD_Y, center - newHeight / 2)
    )
  })
}

function applyPaceStep(state: MatchRuntimeState): void {
  const factor = RALLY_PACE.ballSpeedMultiplier
  state.ball.vx *= factor
  state.ball.vy *= factor

  const floor = minPaddleHeight()
  const currentHeight = state.paddles.left.height
  if (currentHeight > floor + 0.01) {
    const newHeight = Math.max(
      floor,
      currentHeight * RALLY_PACE.paddleShrinkMultiplier
    )
    resizePaddles(state, newHeight)
  }
}

/** Incrémente le compteur de renvois et applique les paliers franchis. */
export function onPaddleHit(state: MatchRuntimeState): void {
  state.rallyHits += 1
  const targetLevel = Math.floor(state.rallyHits / RALLY_PACE.hitsPerStep)
  while (state.paceLevel < targetLevel) {
    state.paceLevel += 1
    applyPaceStep(state)
  }
}

/** Remise à zéro après un point marqué. */
export function resetRallyPace(state: MatchRuntimeState): void {
  state.rallyHits = 0
  state.paceLevel = 0
  resizePaddles(state, PADDLE_BASE_HEIGHT)
}
