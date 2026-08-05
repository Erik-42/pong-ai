import { describe, expect, it } from 'vitest'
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

  it('random renvoie -1 ou 1', () => {
    const samples = new Set<number>()
    for (let i = 0; i < 40; i += 1) {
      samples.add(getAIMove('random', baseContext()))
    }
    expect([...samples].every((v) => v === -1 || v === 1)).toBe(true)
    expect(samples.size).toBeGreaterThan(1)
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
