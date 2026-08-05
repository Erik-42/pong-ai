import { describe, expect, it } from 'vitest'
import {
  createGameBodySchema,
  updateGameBodySchema,
} from '@/lib/server/games/schemas'

describe('createGameBodySchema', () => {
  it('accepte un payload PvIA valide', () => {
    const parsed = createGameBodySchema.parse({
      mode: 'player-vs-ai',
      player1AI: 'player',
      player2AI: 'chaser',
    })
    expect(parsed.mode).toBe('player-vs-ai')
    expect(parsed.player2AI).toBe('chaser')
  })

  it('applique les defaults IA', () => {
    const parsed = createGameBodySchema.parse({ mode: 'ai-auto' })
    expect(parsed.player1AI).toBe('player')
    expect(parsed.player2AI).toBe('player')
  })

  it('refuse un mode inconnu', () => {
    expect(() =>
      createGameBodySchema.parse({ mode: 'chess' })
    ).toThrow()
  })
})

describe('updateGameBodySchema', () => {
  it('accepte input avec side', () => {
    const parsed = updateGameBodySchema.parse({
      action: 'input',
      side: 'left',
      up: true,
      down: false,
    })
    expect(parsed.action).toBe('input')
    expect(parsed.up).toBe(true)
  })

  it('accepte join sans side', () => {
    const parsed = updateGameBodySchema.parse({ action: 'join' })
    expect(parsed.side).toBeUndefined()
  })

  it('refuse une action invalide', () => {
    expect(() =>
      updateGameBodySchema.parse({ action: 'explode' })
    ).toThrow()
  })
})
