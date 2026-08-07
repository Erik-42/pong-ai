/** Particules pixel rétro pour le canvas Pong. */

export type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
}

export function spawnBurst(
  particles: Particle[],
  x: number,
  y: number,
  count = 14
) {
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4
    const speed = 1.2 + Math.random() * 2.8
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      maxLife: 1,
      size: 2 + Math.floor(Math.random() * 3),
    })
  }
}

export function stepParticles(particles: Particle[]) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i]
    p.x += p.vx
    p.y += p.vy
    p.vy += 0.04
    p.life -= 0.03
    if (p.life <= 0) {
      particles.splice(i, 1)
    }
  }
}

export function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: Particle[]
) {
  for (const p of particles) {
    const alpha = Math.max(0, p.life)
    ctx.fillStyle = `rgba(255,255,255,${alpha})`
    ctx.fillRect(
      Math.round(p.x),
      Math.round(p.y),
      p.size,
      p.size
    )
  }
}
