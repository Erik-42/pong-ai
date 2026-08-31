import { describe, expect, it } from 'vitest'
import { GameEngine } from '@/lib/server/game-engine/engine'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'
import { MATCH_WIN_SCORE, PONG_PACE } from '@/lib/game-pace'

function makePlayingMatch(engine: GameEngine, maxScore = MATCH_WIN_SCORE): MatchRuntimeState {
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
  state.startsAt = Date.now() - 1000
  state.prepReady = true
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
      maxScore: MATCH_WIN_SCORE,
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
      maxScore: MATCH_WIN_SCORE,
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
    state.ball.y = 10
    state.paddles.left.y = 400
    state.ball.x = -1
    state.ball.vx = -PONG_PACE.ballInitialVx
    // Humain : fenêtre de grâce (~8 ticks) avant validation du but
    for (let i = 0; i < 10; i++) {
      engine.tick(state)
      if (state.score.right === 1) {
        break
      }
    }
    expect(state.score.right).toBe(1)
    expect(state.ball.x).toBe(state.width / 2)
  })

  it('termine la partie au 10e point', () => {
    const state = makePlayingMatch(engine, MATCH_WIN_SCORE)
    state.score.left = MATCH_WIN_SCORE - 1
    // Hors zone raquette pour ne pas rebondir avant le point
    state.ball.y = 10
    state.paddles.right.y = 400
    state.ball.x = 801
    state.ball.vx = PONG_PACE.ballInitialVx
    engine.tick(state)
    expect(state.score.left).toBe(MATCH_WIN_SCORE)
    expect(state.status).toBe('finished')
    expect(state.winner).toBe('left')
  })

  it('rebondit sur la raquette droite (humain à droite)', () => {
    const state = makePlayingMatch(engine)
    state.left = { kind: 'ai', aiType: 'chaser' }
    state.right = { kind: 'human', userId: 'u1' }
    state.ball.x = 760
    state.ball.y = 300
    state.ball.vx = PONG_PACE.ballInitialVx
    state.ball.vy = 0
    state.paddles.right.y = 250
    for (let i = 0; i < 40; i++) {
      engine.tick(state)
    }
    expect(state.ball.vx).toBeLessThan(0)
    expect(state.score.left).toBe(0)
    expect(state.ball.x).toBeLessThan(state.width)
  })

  it('rebondit vers l’adversaire au contact de la raquette gauche', () => {
    const state = makePlayingMatch(engine)
    state.ball.x = 40
    state.ball.y = 300
    state.ball.vx = -PONG_PACE.ballInitialVx
    state.ball.vy = 1.5
    state.paddles.left.y = 250
    for (let i = 0; i < 20; i++) {
      engine.tick(state)
    }
    expect(state.ball.vx).toBeGreaterThan(0)
    expect(state.score.right).toBe(0)
    expect(state.ball.x).toBeGreaterThan(24)
  })

  it('ne marque pas le même tick qu’un rebond droite (anti-tunnel)', () => {
    const state = makePlayingMatch(engine)
    state.ball.x = 790
    state.ball.y = 300
    state.ball.vx = 12
    state.ball.vy = 0
    state.paddles.right.y = 250
    engine.tick(state)
    expect(state.ball.vx).toBeLessThan(0)
    expect(state.score.left).toBe(0)
    expect(state.ball.x).toBeLessThan(state.width)
  })

  it('utilise paddleY client pour la collision droite', () => {
    const state = makePlayingMatch(engine)
    state.left = { kind: 'ai', aiType: 'chaser' }
    state.right = { kind: 'human', userId: 'u1' }
    // Raquette serveur loin de la balle
    state.paddles.right.y = 50
    state.ball.x = 760
    state.ball.y = 300
    state.ball.vx = 4
    state.ball.vy = 0
    // Client envoie la Y affichée (alignée sur la balle)
    engine.applyInput(state, 'right', { up: false, down: false, paddleY: 260 })
    for (let i = 0; i < 20; i++) {
      engine.tick(state)
    }
    expect(state.paddles.right.y).toBe(260)
    expect(state.ball.vx).toBeLessThan(0)
    expect(state.score.left).toBe(0)
  })

  it('sauve un point si la balle a dépassé la ligne mais touche encore la raquette', () => {
    const state = makePlayingMatch(engine)
    state.paddles.left.y = 250
    state.ball.x = -2
    state.ball.y = 300
    state.ball.vx = -PONG_PACE.ballInitialVx
    state.ball.vy = 0
    engine.tick(state)
    expect(state.score.right).toBe(0)
    expect(state.ball.vx).toBeGreaterThan(0)
    expect(state.ball.x).toBeGreaterThan(0)
  })

  it('sauve au moment où paddleY arrive alors que la balle a déjà dépassé', () => {
    const state = makePlayingMatch(engine)
    state.paddles.left.y = 50
    state.ball.x = -2
    state.ball.y = 300
    state.ball.vx = -PONG_PACE.ballInitialVx
    state.ball.vy = 0
    // Arme la grâce (paddle trop loin pour late-save immédiat)
    engine.tick(state)
    expect(state.score.right).toBe(0)
    engine.applyInput(state, 'left', {
      up: false,
      down: false,
      paddleY: 260,
    })
    expect(state.score.right).toBe(0)
    expect(state.ball.vx).toBeGreaterThan(0)
    expect(state.paddles.left.y).toBe(260)
  })

  it('ne rebondit pas via paddleY tant que la balle n’a pas atteint la raquette', () => {
    const state = makePlayingMatch(engine)
    state.paddles.left.y = 250
    state.ball.x = 55
    state.ball.y = 300
    state.ball.vx = -PONG_PACE.ballInitialVx
    state.ball.vy = 0
    engine.applyInput(state, 'left', {
      up: false,
      down: false,
      paddleY: 250,
    })
    expect(state.ball.vx).toBeLessThan(0)
    expect(state.ball.x).toBe(55)
  })

  it('ne rebondit pas via paddleY si la balle est encore devant la face', () => {
    const state = makePlayingMatch(engine)
    state.paddles.left.y = 250
    state.ball.x = 34
    state.ball.y = 300
    state.ball.vx = -PONG_PACE.ballInitialVx
    state.ball.vy = 0
    engine.applyInput(state, 'left', {
      up: false,
      down: false,
      paddleY: 250,
    })
    expect(state.ball.vx).toBeLessThan(0)
    expect(state.ball.x).toBe(34)
  })

  it('sauve pendant la fenêtre de grâce après un but fantôme', () => {
    const state = makePlayingMatch(engine)
    state.paddles.left.y = 50
    state.ball.x = -2
    state.ball.y = 300
    state.ball.vx = -PONG_PACE.ballInitialVx
    state.ball.vy = 0
    // Arme la grâce (paddle trop loin pour late-save immédiat)
    engine.tick(state)
    expect(state.score.right).toBe(0)
    // paddleY arrive ensuite
    engine.applyInput(state, 'left', {
      up: false,
      down: false,
      paddleY: 260,
    })
    expect(state.score.right).toBe(0)
    expect(state.ball.vx).toBeGreaterThan(0)
    expect(state.ball.x).toBeGreaterThan(0)
  })

  it('ignore les inputs si la partie est finished', () => {
    const state = makePlayingMatch(engine)
    state.status = 'finished'
    state.inputs.left = { up: false, down: false }
    engine.applyInput(state, 'left', { up: true, down: false })
    expect(state.inputs.left.up).toBe(false)
  })
})
