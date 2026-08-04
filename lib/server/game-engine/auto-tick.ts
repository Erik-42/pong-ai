import { matchStore } from '@/lib/server/game-engine/store'
import { tickMatch } from '@/lib/server/games/tick-match'

const TARGET_FPS = 60
const TICK_MS = Math.floor(1000 / TARGET_FPS)

/**
 * Démarre la boucle serveur (60 FPS) une seule fois.
 * Physique synchrone — pas de file d’async qui s’empile.
 */
export function ensureMatchTickerStarted() {
  const globalTicker = globalThis as unknown as {
    __pongMatchTickerStarted?: boolean
  }

  if (
    globalTicker.__pongMatchTickerStarted ||
    process.env.DISABLE_MATCH_TICKER === '1'
  ) {
    return
  }
  globalTicker.__pongMatchTickerStarted = true

  setInterval(() => {
    for (const m of matchStore.list()) {
      if (m.status === 'finished') {
        continue
      }
      tickMatch(m.id)
    }
  }, TICK_MS)
}
