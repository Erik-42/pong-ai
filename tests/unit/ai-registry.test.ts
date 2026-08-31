import { afterEach, describe, expect, it, vi } from 'vitest'
import { getAIMove } from '@/lib/server/ai/registry'
import type { AIMoveContext } from '@/lib/server/ai/registry'

function baseContext(overrides: Partial<AIMoveContext> = {}): AIMoveContext {
  return {
    ball: { x: 400, y: 400, vx: 3, vy: 2, radius: 8 },
    paddle: { y: 200, width: 12, height: 100, speed: 6 },
    canvasHeight: 600,
    targetX: 788,
    ...overrides,
  }
}

describe('getAIMove', () => {
  it('chaser descend si la balle est plus bas', () => {
    const dir = getAIMove(
      'chaser',
      baseContext({
        ball: { x: 400, y: 500, vx: -1, vy: 0, radius: 8 },
        paddle: { y: 100, width: 12, height: 100, speed: 6 },
      })
    )
    expect(dir).toBe(1)
  })

  it('chaser monte si la balle est plus haut', () => {
    const dir = getAIMove(
      'chaser',
      baseContext({
        ball: { x: 400, y: 50, vx: -1, vy: 0, radius: 8 },
        paddle: { y: 400, width: 12, height: 100, speed: 6 },
      })
    )
    expect(dir).toBe(-1)
  })

  it('chaser reste si centré sur la balle', () => {
    const dir = getAIMove(
      'chaser',
      baseContext({
        ball: { x: 400, y: 250, vx: -1, vy: 0, radius: 8 },
        paddle: { y: 200, width: 12, height: 100, speed: 6 },
      })
    )
    expect(dir).toBe(0)
  })

  it('random suit la balle (direction cohérente, pas un flip chaque tick)', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'))

    let downVotes = 0
    let upVotes = 0
    try {
      for (let i = 0; i < 30; i += 1) {
        // timeNoise() bucketise sur ~220 ms — avancer le temps pour varier mood/deadzone
        vi.advanceTimersByTime(250)

        const d = getAIMove(
          'random',
          baseContext({
            ball: { x: 80, y: 520, vx: -2, vy: 0, radius: 8 },
            paddle: { y: 40, width: 12, height: 100, speed: 6 },
            targetX: 48,
          })
        )
        const u = getAIMove(
          'random',
          baseContext({
            ball: { x: 80, y: 40, vx: -2, vy: 0, radius: 8 },
            paddle: { y: 420, width: 12, height: 100, speed: 6 },
            targetX: 48,
          })
        )
        expect([-1, 0, 1]).toContain(d)
        expect([-1, 0, 1]).toContain(u)
        if (d === 1) downVotes += 1
        if (u === -1) upVotes += 1
      }
      expect(downVotes).toBeGreaterThan(15)
      expect(upVotes).toBeGreaterThan(15)
    } finally {
      vi.useRealTimers()
    }
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('predictive et perfect renvoient une direction valide', () => {
    const ctx = baseContext({
      ball: { x: 100, y: 300, vx: 4, vy: 1, radius: 8 },
      paddle: { y: 100, width: 12, height: 100, speed: 6 },
      targetX: 788,
    })
    for (const type of ['predictive', 'perfect'] as const) {
      const dir = getAIMove(type, ctx)
      expect([-1, 0, 1]).toContain(dir)
    }
  })
})
