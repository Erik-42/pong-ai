import { describe, expect, it } from 'vitest'
import {
  clampBallVy,
  getMaxBallVy,
  minPaddleHeight,
  onPaddleHit,
  resetRallyPace,
} from '@/lib/server/game-engine/rally-pace'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'
import { PADDLE_BASE_HEIGHT, PONG_PACE, MATCH_WIN_SCORE } from '@/lib/game-pace'
import { DEFAULT_RALLY_HANDICAP_ID, HANDICAP_0 } from '@/lib/handicap/handicap'

function makeRallyState(): MatchRuntimeState {
  return {
    id: 'rally',
    mode: 'ai-auto',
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
    left: { kind: 'ai', aiType: 'chaser' },
    right: { kind: 'ai', aiType: 'predictive' },
    winner: null,
    startedAt: Date.now(),
    updatedAt: Date.now(),
    lastSpectatorAt: Date.now(),
    maxScore: MATCH_WIN_SCORE,
    rallyHandicapId: DEFAULT_RALLY_HANDICAP_ID,
    rallyHits: 0,
    handicapLevel: 0,
  }
}

describe('handicap_0 (rally-pace)', () => {
  it('expose l’identifiant handicap_0', () => {
    expect(HANDICAP_0.id).toBe('handicap_0')
  })

  it('accélère la balle et rétrécit les raquettes à chaque palier', () => {
    const state = makeRallyState()
    const vx0 = state.ball.vx
    const h0 = state.paddles.left.height

    for (let i = 0; i < HANDICAP_0.hitsPerStep; i += 1) {
      onPaddleHit(state)
    }

    expect(state.handicapLevel).toBe(1)
    expect(Math.abs(state.ball.vx)).toBeGreaterThan(Math.abs(vx0))
    expect(state.paddles.left.height).toBeLessThan(h0)
  })

  it('ne réduit plus les raquettes au tiers de la taille initiale', () => {
    const state = makeRallyState()
    const floor = minPaddleHeight(HANDICAP_0)

    while (state.paddles.left.height > floor + 0.5) {
      for (let i = 0; i < HANDICAP_0.hitsPerStep; i += 1) {
        onPaddleHit(state)
      }
    }

    const heightAtFloor = state.paddles.left.height
    const vxBefore = state.ball.vx

    for (let i = 0; i < HANDICAP_0.hitsPerStep; i += 1) {
      onPaddleHit(state)
    }

    expect(state.paddles.left.height).toBeLessThanOrEqual(heightAtFloor + 0.01)
    expect(state.paddles.left.height).toBeGreaterThanOrEqual(floor - 0.1)
    expect(Math.abs(state.ball.vx)).toBeGreaterThan(Math.abs(vxBefore))
  })

  it('remet vitesse et taille à zéro après resetRallyPace', () => {
    const state = makeRallyState()
    for (let i = 0; i < HANDICAP_0.hitsPerStep * 3; i += 1) {
      onPaddleHit(state)
    }

    resetRallyPace(state)

    expect(state.rallyHits).toBe(0)
    expect(state.handicapLevel).toBe(0)
    expect(state.paddles.left.height).toBe(PADDLE_BASE_HEIGHT)
  })

  it('augmente le plafond |vy| avec le handicapLevel', () => {
    expect(getMaxBallVy(1, HANDICAP_0)).toBeGreaterThan(getMaxBallVy(0, HANDICAP_0))
    expect(clampBallVy(99, 0, HANDICAP_0)).toBe(getMaxBallVy(0, HANDICAP_0))
  })
})
