import { matchStore } from '@/lib/server/game-engine/store'

const TARGET_FPS = 60
const TICK_MS = Math.floor(1000 / TARGET_FPS)

let started = false
let tickMatch: ((gameId: string) => Promise<void>) | undefined

/**
 * Démarre la boucle serveur (60 FPS) une seule fois.
 * Appelée depuis les routes API `/api/games` (runtime Node), pas depuis `instrumentation`
 * (graphe Webpack sans `crypto` pour les modules type Pusher).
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
  started = true

  setInterval(() => {
    void (async () => {
      if (!tickMatch) {
        tickMatch = (await import('@/lib/server/games/tick-match')).tickMatch
      }
      for (const m of matchStore.list()) {
        if (m.status === 'finished') {
          continue
        }
        void tickMatch(m.id)
      }
    })()
  }, TICK_MS)
}
