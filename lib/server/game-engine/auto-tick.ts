import { matchStore } from '@/lib/server/game-engine/store'
import { purgeStaleMatches } from '@/lib/server/game-engine/purge-stale'
import { tickMatch } from '@/lib/server/games/tick-match'

const TARGET_FPS = 60
const TICK_MS = Math.floor(1000 / TARGET_FPS)
const PURGE_EVERY_N = 60 // ~1 s

/**
 * Démarre la boucle serveur (60 FPS) une seule fois.
 * setTimeout enchaîné (pas setInterval) : sous charge CPU on ne s’empile pas
 * de ticks → évite les freezes puis « rattrapage » saccadé.
 */
export function ensureMatchTickerStarted() {
  const globalTicker = globalThis as unknown as {
    __pongMatchTickerStarted?: boolean
    __pongPurgeCounter?: number
    __pongTickerTimer?: ReturnType<typeof setTimeout>
  }

  if (
    globalTicker.__pongMatchTickerStarted ||
    process.env.DISABLE_MATCH_TICKER === '1'
  ) {
    return
  }
  globalTicker.__pongMatchTickerStarted = true
  globalTicker.__pongPurgeCounter = 0

  const loop = () => {
    const started = Date.now()
    try {
      globalTicker.__pongPurgeCounter =
        (globalTicker.__pongPurgeCounter ?? 0) + 1
      if ((globalTicker.__pongPurgeCounter ?? 0) % PURGE_EVERY_N === 0) {
        purgeStaleMatches()
      }

      for (const m of matchStore.list()) {
        if (m.status === 'finished') {
          continue
        }
        tickMatch(m.id)
      }
    } finally {
      const elapsed = Date.now() - started
      // Si le tick a dépassé TICK_MS, on enchaîne dès que possible sans cumul.
      const delay = Math.max(0, TICK_MS - elapsed)
      globalTicker.__pongTickerTimer = setTimeout(loop, delay)
    }
  }

  globalTicker.__pongTickerTimer = setTimeout(loop, TICK_MS)
}
