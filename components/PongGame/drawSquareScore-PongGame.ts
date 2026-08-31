import type { GameThemeTokens } from '@/lib/game-theme/game-theme'
import { clampMatchScoreDisplay } from '@/lib/game-pace'

/**
 * Dessine un score sur 2 chiffres en blocs carrés (style Pong / 7 segments pixel).
 */

type CellGrid = readonly (readonly (0 | 1)[])[]

const DIGITS: Record<string, CellGrid> = {
  '0': [
    [1, 1, 1],
    [1, 0, 1],
    [1, 0, 1],
    [1, 0, 1],
    [1, 1, 1],
  ],
  '1': [
    [0, 1, 0],
    [0, 1, 0],
    [0, 1, 0],
    [0, 1, 0],
    [0, 1, 0],
  ],
  '2': [
    [1, 1, 1],
    [0, 0, 1],
    [1, 1, 1],
    [1, 0, 0],
    [1, 1, 1],
  ],
  '3': [
    [1, 1, 1],
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 1],
    [1, 1, 1],
  ],
  '4': [
    [1, 0, 1],
    [1, 0, 1],
    [1, 1, 1],
    [0, 0, 1],
    [0, 0, 1],
  ],
  '5': [
    [1, 1, 1],
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 1],
    [1, 1, 1],
  ],
  '6': [
    [1, 1, 1],
    [1, 0, 0],
    [1, 1, 1],
    [1, 0, 1],
    [1, 1, 1],
  ],
  '7': [
    [1, 1, 1],
    [0, 0, 1],
    [0, 0, 1],
    [0, 0, 1],
    [0, 0, 1],
  ],
  '8': [
    [1, 1, 1],
    [1, 0, 1],
    [1, 1, 1],
    [1, 0, 1],
    [1, 1, 1],
  ],
  '9': [
    [1, 1, 1],
    [1, 0, 1],
    [1, 1, 1],
    [0, 0, 1],
    [1, 1, 1],
  ],
}

function drawDigit(
  ctx: CanvasRenderingContext2D,
  digit: string,
  x: number,
  y: number,
  cell: number,
  gap: number
) {
  const grid = DIGITS[digit] ?? DIGITS['0']
  const step = cell + gap
  for (let row = 0; row < grid.length; row += 1) {
    for (let col = 0; col < grid[row].length; col += 1) {
      if (grid[row][col]) {
        ctx.fillRect(x + col * step, y + row * step, cell, cell)
      }
    }
  }
}

/** Largeur d’un chiffre (3 colonnes + gaps). */
function digitWidth(cell: number, gap: number) {
  return 3 * cell + 2 * gap
}

/**
 * Dessine un score 00–09 centré horizontalement sur `centerX`.
 * Les carrés d’un même chiffre sont jointifs (gap = 0 par défaut).
 */
export function drawSquareScore(
  ctx: CanvasRenderingContext2D,
  value: number,
  centerX: number,
  top: number,
  theme: GameThemeTokens,
  cell = 10,
  gap = 0,
  glow = false
) {
  const text = String(clampMatchScoreDisplay(value)).padStart(2, '0')
  const digitW = digitWidth(cell, gap)
  const spacing = cell * 2
  const totalW = digitW * 2 + spacing
  let x = centerX - totalW / 2
  const y = top

  ctx.fillStyle = theme.phosphorBright
  if (glow) {
    ctx.save()
    ctx.shadowColor = theme.phosphorBrightHalo
    ctx.shadowBlur = 28
    for (const ch of text) {
      drawDigit(ctx, ch, x, y, cell, gap)
      x += digitW + spacing
    }
    ctx.shadowBlur = 14
    x = centerX - totalW / 2
    for (const ch of text) {
      drawDigit(ctx, ch, x, y, cell, gap)
      x += digitW + spacing
    }
    ctx.shadowBlur = 0
    x = centerX - totalW / 2
    for (const ch of text) {
      drawDigit(ctx, ch, x, y, cell, gap)
      x += digitW + spacing
    }
    ctx.restore()
    return
  }
  for (const ch of text) {
    drawDigit(ctx, ch, x, y, cell, gap)
    x += digitW + spacing
  }
}
