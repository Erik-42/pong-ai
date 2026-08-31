import { COURT_PAD_Y } from '@/lib/court-layout'
import { PADDLE_BASE_HEIGHT } from '@/lib/game-pace'
import {
  getRallyHandicap,
  type RallyHandicapConfig,
} from '@/lib/handicap/handicap'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'

const BASE_MAX_BALL_VY = 5.5

function activeHandicap(state: MatchRuntimeState): RallyHandicapConfig {
  return getRallyHandicap(state.rallyHandicapId)
}

export function getMaxBallVy(
  handicapLevel: number,
  handicap: RallyHandicapConfig = getRallyHandicap()
): number {
  return (
    BASE_MAX_BALL_VY * handicap.ballSpeedMultiplier ** handicapLevel
  )
}

export function minPaddleHeight(
  handicap: RallyHandicapConfig = getRallyHandicap()
): number {
  return PADDLE_BASE_HEIGHT * handicap.minPaddleHeightRatio
}

export function clampBallVy(
  vy: number,
  handicapLevel: number,
  handicap: RallyHandicapConfig = getRallyHandicap()
): number {
  const max = getMaxBallVy(handicapLevel, handicap)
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

function applyHandicapStep(
  state: MatchRuntimeState,
  handicap: RallyHandicapConfig
): void {
  const factor = handicap.ballSpeedMultiplier
  state.ball.vx *= factor
  state.ball.vy *= factor

  const floor = minPaddleHeight(handicap)
  const currentHeight = state.paddles.left.height
  if (currentHeight > floor + 0.01) {
    const newHeight = Math.max(
      floor,
      currentHeight * handicap.paddleShrinkMultiplier
    )
    resizePaddles(state, newHeight)
  }
}

/** Incrémente le compteur de renvois et applique les paliers franchis. */
export function onPaddleHit(state: MatchRuntimeState): void {
  const handicap = activeHandicap(state)
  state.rallyHits += 1
  const targetLevel = Math.floor(state.rallyHits / handicap.hitsPerStep)
  while (state.handicapLevel < targetLevel) {
    state.handicapLevel += 1
    applyHandicapStep(state, handicap)
  }
}

/** Remise à zéro après un point marqué. */
export function resetRallyPace(state: MatchRuntimeState): void {
  state.rallyHits = 0
  state.handicapLevel = 0
  resizePaddles(state, PADDLE_BASE_HEIGHT)
}
