import { describe, expect, it } from 'vitest'
import {
  GAME_THEME_ORIGINAL_CLASS,
  GAME_THEME_ORIGINAL_DEFAULTS,
  GAME_THEME_ORIGINAL_ID,
  readGameThemeTokens,
} from '@/lib/game-theme/game-theme'

describe('game-theme', () => {
  it('expose theme_original comme identifiant et classe racine', () => {
    expect(GAME_THEME_ORIGINAL_ID).toBe('theme_original')
    expect(GAME_THEME_ORIGINAL_CLASS).toBe('theme_original')
  })

  it('retourne les valeurs par défaut sans racine DOM', () => {
    expect(readGameThemeTokens(null)).toEqual(GAME_THEME_ORIGINAL_DEFAULTS)
  })
})
