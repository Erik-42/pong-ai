/**
 * Distorsion barrel CRT : aux bords G/D, le contenu est compressé
 * verticalement vers le centre — les raquettes épousent les coins du tube.
 */
export function blitCrtBarrel(
  dest: CanvasRenderingContext2D,
  source: CanvasImageSource,
  width: number,
  height: number,
  strength = 0.16,
  background = '#040c07'
) {
  dest.fillStyle = background
  dest.fillRect(0, 0, width, height)

  const slices = 72
  const cx = (width - 1) / 2

  for (let i = 0; i < slices; i += 1) {
    const sx = Math.floor((i * width) / slices)
    const ex = Math.floor(((i + 1) * width) / slices)
    const sw = ex - sx
    if (sw <= 0) {
      continue
    }
    const midX = sx + sw / 2
    const nx = (midX - cx) / cx
    const k = strength * nx * nx
    const dh = height * (1 - k)
    const dy = (height - dh) / 2
    dest.drawImage(source, sx, 0, sw, height, sx, dy, sw, dh)
  }
}
