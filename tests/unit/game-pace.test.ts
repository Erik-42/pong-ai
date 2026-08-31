import { describe, expect, it } from 'vitest'
import {
  clampMatchScoreDisplay,
  MATCH_SCORE_DISPLAY_MAX,
  MATCH_WIN_SCORE,
} from '@/lib/game-pace'

describe('match score', () => {
  it('gagne au 10e point', () => {
    expect(MATCH_WIN_SCORE).toBe(10)
  })

  it('affiche le score CRT de 00 à 09', () => {
    expect(MATCH_SCORE_DISPLAY_MAX).toBe(9)
    expect(clampMatchScoreDisplay(0)).toBe(0)
    expect(clampMatchScoreDisplay(9)).toBe(9)
    expect(clampMatchScoreDisplay(10)).toBe(9)
    expect(clampMatchScoreDisplay(-1)).toBe(0)
  })
})
