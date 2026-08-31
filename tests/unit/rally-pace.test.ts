import { describe, expect, it } from 'vitest'
import {
  clampBallVy,
  getMaxBallVy,
  minPaddleHeight,
  onPaddleHit,
  resetRallyPace,
} from '@/lib/server/game-engine/rally-pace'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'
import { PADDLE_BASE_HEIGHT, PONG_PACE, RALLY_PACE } from '@/lib/game-pace'

function makeRallyState(): MatchRuntimeState {
  return {
    id: 'rally',
    mode: 'player-vs-player',
    status: 'playing',
    width: 800,
    height: 600,
    ball: {
      x: 400,
      y: 300,
      vx: PONG_PACE.ballInitialVx,
      vy: PONG_PACE.ballInitialVy,
      radius: 8,
    },
    paddles: {
      left: {
        y: 250,
        width: 12,
        height: PADDLE_BASE_HEIGHT,
        speed: PONG_PACE.paddleSpeed,
      },
      right: {
        y: 250,
        width: 12,
        height: PADDLE_BASE_HEIGHT,
        speed: PONG_PACE.paddleSpeed,
      },
    },
    score: { left: 0, right: 0 },
    inputs: {
      left: { up: false, down: false },
      right: { up: false, down: false },
    },
    left: { kind: 'human', userId: 'a' },
    right: { kind: 'human', userId: 'b' },
    winner: null,
    startedAt: Date.now(),
    updatedAt: Date.now(),
    lastSpectatorAt: Date.now(),
    maxScore: 7,
    rallyHits: 0,
    paceLevel: 0,
  }
}

describe('rally-pace', () => {
  it('accélère la balle et rétrécit les raquettes à chaque palier', () => {
    const state = makeRallyState()
    const vx0 = state.ball.vx
    const h0 = state.paddles.left.height

    for (let i = 0; i < RALLY_PACE.hitsPerStep; i += 1) {
      onPaddleHit(state)
    }

    expect(state.paceLevel).toBe(1)
    expect(Math.abs(state.ball.vx)).toBeGreaterThan(Math.abs(vx0))
    expect(state.paddles.left.height).toBeLessThan(h0)
    expect(state.paddles.right.height).toBe(state.paddles.left.height)
  })

  it('ne réduit plus les raquettes au tiers de la taille initiale', () => {
    const state = makeRallyState()
    const floor = minPaddleHeight()

    while (state.paddles.left.height > floor + 0.5) {
      for (let i = 0; i < RALLY_PACE.hitsPerStep; i += 1) {
        onPaddleHit(state)
      }
    }

    const heightAtFloor = state.paddles.left.height
    const paceAtFloor = state.paceLevel
    const vxBefore = state.ball.vx

    for (let i = 0; i < RALLY_PACE.hitsPerStep; i += 1) {
      onPaddleHit(state)
    }

    expect(state.paddles.left.height).toBeGreaterThanOrEqual(floor - 0.1)
    expect(state.paddles.left.height).toBeLessThanOrEqual(heightAtFloor + 0.01)
    expect(state.paceLevel).toBeGreaterThan(paceAtFloor)
    expect(Math.abs(state.ball.vx)).toBeGreaterThan(Math.abs(vxBefore))
  })

  it('remet vitesse et taille à zéro après resetRallyPace', () => {
    const state = makeRallyState()
    for (let i = 0; i < RALLY_PACE.hitsPerStep * 3; i += 1) {
      onPaddleHit(state)
    }

    resetRallyPace(state)

    expect(state.rallyHits).toBe(0)
    expect(state.paceLevel).toBe(0)
    expect(state.paddles.left.height).toBe(PADDLE_BASE_HEIGHT)
    expect(state.paddles.right.height).toBe(PADDLE_BASE_HEIGHT)
  })

  it('augmente le plafond |vy| avec le paceLevel', () => {
    expect(getMaxBallVy(1)).toBeGreaterThan(getMaxBallVy(0))
    expect(clampBallVy(99, 0)).toBe(getMaxBallVy(0))
    expect(clampBallVy(-99, 2)).toBe(-getMaxBallVy(2))
  })
})
