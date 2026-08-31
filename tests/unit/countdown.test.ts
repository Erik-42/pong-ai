import { describe, expect, it } from 'vitest'
import { MATCH_COUNTDOWN_MS, MATCH_WIN_SCORE } from '@/lib/game-pace'
import {
  armMatchCountdown,
  startMatchCountdown,
} from '@/lib/server/game-engine/countdown'
import { GameEngine } from '@/lib/server/game-engine/engine'

describe('match countdown', () => {
  const engine = new GameEngine()

  it('arme toujours 3 s fraîches à la 1ʳᵉ synchro', () => {
    const match = engine.createMatch({
      id: 'c1',
      mode: 'player-vs-ai',
      width: 800,
      height: 600,
      maxScore: MATCH_WIN_SCORE,
      left: { kind: 'human', userId: 'u1' },
      right: { kind: 'ai', aiType: 'chaser' },
    })
    match.status = 'playing'
    match.startsAt = Date.now() + 500
    match.prepReady = false

    armMatchCountdown(match)

    expect(match.prepReady).toBe(true)
    expect(match.countdownRemainingMs).toBeGreaterThan(MATCH_COUNTDOWN_MS - 200)
    expect(match.startsAt).toBeGreaterThan(Date.now() + MATCH_COUNTDOWN_MS - 200)
  })

  it('ne réarme pas si déjà prepReady', () => {
    const match = engine.createMatch({
      id: 'c2',
      mode: 'ai-vs-ai',
      width: 800,
      height: 600,
      maxScore: MATCH_WIN_SCORE,
      left: { kind: 'ai', aiType: 'chaser' },
      right: { kind: 'ai', aiType: 'predictive' },
    })
    match.status = 'playing'
    const ends = Date.now() + 1500
    match.startsAt = ends
    match.prepReady = true
    match.countdownRemainingMs = 1500

    armMatchCountdown(match)

    expect(match.startsAt).toBe(ends)
  })

  it('startMatchCountdown pose un décompte frais (PvP)', () => {
    const match = engine.createMatch({
      id: 'c3',
      mode: 'player-vs-player',
      width: 800,
      height: 600,
      maxScore: MATCH_WIN_SCORE,
      left: { kind: 'human', userId: 'a' },
      right: { kind: 'human', userId: 'b' },
    })
    match.status = 'playing'
    match.startsAt = undefined
    match.prepReady = false

    startMatchCountdown(match)

    expect(match.prepReady).toBe(true)
    expect(match.startsAt).toBeGreaterThan(Date.now())
    expect(match.countdownRemainingMs).toBeGreaterThan(0)
  })
})
