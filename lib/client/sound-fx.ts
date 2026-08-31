/**
 * Sons rétro via Web Audio API (pas de fichiers binaires).
 * Respecte localStorage `pong-ai-sfx` = "off".
 */

let ctx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null
  }
  if (localStorage.getItem('pong-ai-sfx') === 'off') {
    return null
  }
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!AC) {
      return null
    }
    ctx = new AC()
  }
  return ctx
}

function beep(
  freq: number,
  durationMs: number,
  type: OscillatorType = 'square',
  gain = 0.04
) {
  const audio = getCtx()
  if (!audio) {
    return
  }
  if (audio.state === 'suspended') {
    void audio.resume()
  }
  const osc = audio.createOscillator()
  const g = audio.createGain()
  osc.type = type
  osc.frequency.value = freq
  g.gain.value = gain
  osc.connect(g)
  g.connect(audio.destination)
  const now = audio.currentTime
  osc.start(now)
  g.gain.exponentialRampToValueAtTime(0.001, now + durationMs / 1000)
  osc.stop(now + durationMs / 1000 + 0.02)
}

export function playPaddleHit() {
  beep(440, 40, 'square', 0.035)
}

export function playWallHit() {
  beep(220, 30, 'square', 0.025)
}

export function playScore() {
  beep(660, 80, 'square', 0.05)
  window.setTimeout(() => beep(880, 100, 'square', 0.04), 90)
}

export function playMatchEnd() {
  beep(523, 120, 'square', 0.05)
  window.setTimeout(() => beep(659, 120, 'square', 0.05), 130)
  window.setTimeout(() => beep(784, 180, 'square', 0.055), 260)
}

export function isSfxEnabled() {
  if (typeof window === 'undefined') {
    return true
  }
  return localStorage.getItem('pong-ai-sfx') !== 'off'
}

export function setSfxEnabled(enabled: boolean) {
  if (typeof window === 'undefined') {
    return
  }
  localStorage.setItem('pong-ai-sfx', enabled ? 'on' : 'off')
}
