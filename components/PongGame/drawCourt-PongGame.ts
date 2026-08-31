/**
 * Éléments de terrain canvas style CRT (ligne centrale, halo, balle carrée).
 */

import {
  CRT_PHOSPHOR_BRIGHT,
  CRT_PHOSPHOR_BRIGHT_HALO,
} from '@/lib/court-layout'

const HALO_COLOR = CRT_PHOSPHOR_BRIGHT_HALO
const INK = CRT_PHOSPHOR_BRIGHT

/** Rectangle blanc avec halo phosphorescent fort. */
export function drawHaloRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  blur = 16
) {
  ctx.save()
  ctx.fillStyle = INK
  ctx.shadowColor = HALO_COLOR
  // Halo large puis serré, puis cœur net.
  ctx.shadowBlur = blur * 1.6
  ctx.fillRect(x, y, w, h)
  ctx.shadowBlur = blur
  ctx.fillRect(x, y, w, h)
  ctx.shadowBlur = 0
  ctx.fillRect(x, y, w, h)
  ctx.restore()
}

/**
 * Décalage horizontal dû à la courbure CRT (0 au centre, positif vers les coins).
 * Les deux bords de la raquette prennent le même décalage → épaisseur constante.
 */
function crtCornerShift(py: number, canvasHeight: number) {
  const cy = canvasHeight / 2
  const ny = (py - cy) / cy
  const a = Math.abs(ny)
  if (a < 0.35) {
    return 0
  }
  // Montée douce près des coins uniquement
  const t = (a - 0.35) / 0.65
  return 14 * t * t
}

/**
 * Raquette de largeur constante qui se courbe pour suivre le verre CRT aux coins
 * (pas d’amincissement : tout le rectangle se déforme).
 */
export function drawCrtPaddle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  side: 'left' | 'right',
  canvasHeight: number,
  blur = 18
) {
  const steps = Math.max(8, Math.ceil(h / 6))
  const outer: Array<{ x: number; y: number }> = []
  const inner: Array<{ x: number; y: number }> = []
  let maxShift = 0

  for (let i = 0; i <= steps; i += 1) {
    const py = y + (h * i) / steps
    const shift = crtCornerShift(py, canvasHeight)
    maxShift = Math.max(maxShift, shift)
    if (side === 'left') {
      outer.push({ x: x + shift, y: py })
      inner.push({ x: x + w + shift, y: py })
    } else {
      outer.push({ x: x + w - shift, y: py })
      inner.push({ x: x - shift, y: py })
    }
  }

  if (maxShift < 0.35) {
    drawHaloRect(ctx, x, y, w, h, blur)
    return
  }

  const fillPath = () => {
    ctx.beginPath()
    ctx.moveTo(outer[0].x, outer[0].y)
    for (let i = 1; i < outer.length; i += 1) {
      ctx.lineTo(outer[i].x, outer[i].y)
    }
    for (let i = inner.length - 1; i >= 0; i -= 1) {
      ctx.lineTo(inner[i].x, inner[i].y)
    }
    ctx.closePath()
    ctx.fill()
  }

  ctx.save()
  ctx.fillStyle = INK
  ctx.shadowColor = HALO_COLOR
  ctx.shadowBlur = blur * 1.6
  fillPath()
  ctx.shadowBlur = blur
  fillPath()
  ctx.shadowBlur = 0
  fillPath()
  ctx.restore()
}

/**
 * Pointillés verticaux au centre, avec marge haut/bas (comme l’écran CRT).
 */
export function drawCenterDivider(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  edgeGap = 64,
  dash = 6,
  gap = 8
) {
  const x = Math.floor(width / 2 - dash / 2)
  const top = edgeGap
  const bottom = height - edgeGap
  if (bottom <= top + dash) {
    return
  }
  ctx.save()
  ctx.shadowColor = HALO_COLOR
  ctx.shadowBlur = 12
  ctx.fillStyle = INK
  for (let y = top; y + dash <= bottom; y += dash + gap) {
    ctx.fillRect(x, y, dash, dash)
  }
  ctx.shadowBlur = 6
  for (let y = top; y + dash <= bottom; y += dash + gap) {
    ctx.fillRect(x, y, dash, dash)
  }
  ctx.shadowBlur = 0
  for (let y = top; y + dash <= bottom; y += dash + gap) {
    ctx.fillRect(x, y, dash, dash)
  }
  ctx.restore()
}

/** Balle carrée centrée sur (cx, cy), avec traînée CRT comme sur le hero. */
const ballTrail: Array<{ x: number; y: number }> = []

export function drawSquareBall(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number
) {
  const size = Math.max(4, Math.round(radius * 2))
  const last = ballTrail[0]
  if (!last || Math.hypot(last.x - cx, last.y - cy) > 0.4) {
    ballTrail.unshift({ x: cx, y: cy })
    if (ballTrail.length > 5) {
      ballTrail.length = 5
    }
  }

  for (let i = ballTrail.length - 1; i >= 1; i -= 1) {
    const t = ballTrail[i]
    const alpha = 0.12 + (1 - i / ballTrail.length) * 0.22
    const s = Math.max(3, Math.round(size * (0.55 + (1 - i / ballTrail.length) * 0.35)))
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.fillStyle = INK
    ctx.shadowColor = HALO_COLOR
    ctx.shadowBlur = 6
    ctx.fillRect(Math.round(t.x - s / 2), Math.round(t.y - s / 2), s, s)
    ctx.restore()
  }

  const x = Math.round(cx - size / 2)
  const y = Math.round(cy - size / 2)
  drawHaloRect(ctx, x, y, size, size, 14)
}

export function resetBallTrail() {
  ballTrail.length = 0
}

export type GoalFlash = {
  side: 'left' | 'right'
  until: number
}

/** Point blanc au milieu de la zone du joueur qui encaisse. */
export function drawGoalFlash(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  flash: GoalFlash | null,
  now: number
) {
  if (!flash || now >= flash.until) {
    return
  }
  const life = Math.max(0, (flash.until - now) / 700)
  const size = 14
  const cx = flash.side === 'left' ? width * 0.25 : width * 0.75
  const cy = height / 2
  ctx.save()
  ctx.globalAlpha = Math.min(1, life * 1.2)
  ctx.shadowColor = HALO_COLOR
  ctx.shadowBlur = 14
  ctx.fillStyle = INK
  ctx.fillRect(cx - size / 2, cy - size / 2, size, size)
  ctx.shadowBlur = 0
  ctx.fillRect(cx - size / 2, cy - size / 2, size, size)
  ctx.restore()
}
