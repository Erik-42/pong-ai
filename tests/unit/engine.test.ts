import { describe, expect, it } from 'vitest'
import { GameEngine } from '@/lib/server/game-engine/engine'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'
import { PONG_PACE } from '@/lib/game-pace'

function makePlayingMatch(engine: GameEngine, maxScore = 7): MatchRuntimeState {
  const state = engine.createMatch({
    id: 'test-match',
    mode: 'player-vs-ai',
    width: 800,
    height: 600,
    maxScore,
    left: { kind: 'human', userId: 'u1' },
    right: { kind: 'ai', aiType: 'chaser' },
  })
  state.status = 'playing'
  return state
}

describe('GameEngine', () => {
  const engine = new GameEngine()

  it('crée un match avec scores à zéro et raquettes centrées', () => {
    const state = engine.createMatch({
      id: 'm1',
      mode: 'ai-vs-ai',
      width: 800,
      height: 600,
      maxScore: 7,
      left: { kind: 'ai', aiType: 'random' },
      right: { kind: 'ai', aiType: 'chaser' },
    })

    expect(state.status).toBe('waiting')
    expect(state.score).toEqual({ left: 0, right: 0 })
    expect(state.paddles.left.y).toBe(250)
    expect(state.paddles.right.speed).toBe(PONG_PACE.paddleSpeed)
    expect(state.winner).toBeNull()
  })

  it('applique les inputs et déplace la raquette au tick', () => {
    const state = makePlayingMatch(engine)
    const y0 = state.paddles.left.y
    engine.applyInput(state, 'left', { up: true, down: false })
    engine.tick(state)
    expect(state.paddles.left.y).toBeLessThan(y0)
  })

  it('en waiting : raquettes bougent, balle reste', () => {
    const state = engine.createMatch({
      id: 'wait',
      mode: 'player-vs-player',
      width: 800,
      height: 600,
      maxScore: 7,
      left: { kind: 'human', userId: 'a' },
      right: { kind: 'human' },
    })
    expect(state.status).toBe('waiting')
    const ballX = state.ball.x
    engine.applyInput(state, 'left', { up: false, down: true })
    engine.tick(state)
    expect(state.status).toBe('waiting')
    expect(state.ball.x).toBe(ballX)
    expect(state.paddles.left.y).toBeGreaterThan(250)
  })

  it('marque un point quand la balle sort à gauche', () => {
    const state = makePlayingMatch(engine)
    state.ball.x = -1
    state.ball.vx = -PONG_PACE.ballInitialVx
    engine.tick(state)
    expect(state.score.right).toBe(1)
    expect(state.ball.x).toBe(400)
  })

  it('termine la partie au score max', () => {
    const state = makePlayingMatch(engine, 2)
    state.score.left = 1
    state.ball.x = 801
    state.ball.vx = PONG_PACE.ballInitialVx
    engine.tick(state)
    expect(state.score.left).toBe(2)
    expect(state.status).toBe('finished')
    expect(state.winner).toBe('left')
  })

  it('ignore les inputs si la partie est finished', () => {
    const state = makePlayingMatch(engine)
    state.status = 'finished'
    state.inputs.left = { up: false, down: false }
    engine.applyInput(state, 'left', { up: true, down: false })
    expect(state.inputs.left.up).toBe(false)
  })
})
