import { matchStore } from '@/lib/server/game-engine/store'
import { purgeStaleMatches } from '@/lib/server/game-engine/purge-stale'
import { tickMatch } from '@/lib/server/games/tick-match'

const TARGET_FPS = 60
const TICK_MS = Math.floor(1000 / TARGET_FPS)
const PURGE_EVERY_N = 60 // ~1 s

/**
 * Démarre la boucle serveur (60 FPS) une seule fois.
 * Horloge à pas fixe sans rattrapage : après un freeze CPU on continue
 * sans enchaîner des dizaines de ticks (plus de « reprise brutale »).
 */
export function ensureMatchTickerStarted() {
  const globalTicker = globalThis as unknown as {
    __pongMatchTickerStarted?: boolean
    __pongPurgeCounter?: number
    __pongTickerTimer?: ReturnType<typeof setTimeout>
    __pongNextTickAt?: number
  }

  if (
    globalTicker.__pongMatchTickerStarted ||
    process.env.DISABLE_MATCH_TICKER === '1'
  ) {
    return
  }
  globalTicker.__pongMatchTickerStarted = true
  globalTicker.__pongPurgeCounter = 0
  globalTicker.__pongNextTickAt = Date.now() + TICK_MS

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
      let next = (globalTicker.__pongNextTickAt ?? started) + TICK_MS
      // Rattrapage borné (max 2 ticks) si léger retard ; au-delà on saute.
      let catchUps = 0
      while (next < Date.now() - TICK_MS && catchUps < 2) {
        for (const m of matchStore.list()) {
          if (m.status === 'finished') {
            continue
          }
          tickMatch(m.id)
        }
        next += TICK_MS
        catchUps += 1
      }
      if (next < Date.now() - TICK_MS) {
        globalTicker.__pongNextTickAt = Date.now() + TICK_MS
      } else {
        globalTicker.__pongNextTickAt = next
      }
      const delay = Math.max(
        1,
        (globalTicker.__pongNextTickAt ?? Date.now()) - Date.now()
      )
      globalTicker.__pongTickerTimer = setTimeout(loop, delay)
    }
  }

  globalTicker.__pongTickerTimer = setTimeout(loop, TICK_MS)
}
