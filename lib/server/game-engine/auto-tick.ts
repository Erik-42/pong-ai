import { matchStore } from '@/lib/server/game-engine/store'
import { purgeStaleMatches } from '@/lib/server/game-engine/purge-stale'
import { tickMatch } from '@/lib/server/games/tick-match'

const TARGET_FPS = 60
const TICK_MS = Math.floor(1000 / TARGET_FPS)
const PURGE_EVERY_N = 60 // ~1 s
/** Si aucun tick depuis ce délai, relancer la boucle (HMR / event loop bloqué). */
const STALE_MS = 250

type GlobalTicker = {
  __pongMatchTickerStarted?: boolean
  __pongPurgeCounter?: number
  __pongTickerTimer?: ReturnType<typeof setTimeout>
  __pongNextTickAt?: number
  __pongLastTickAt?: number
  __pongTickerGen?: number
}

/**
 * Démarre la boucle serveur (60 FPS) une seule fois.
 * Relance automatique si le heartbeat est mort (fréquent en `next dev` / HMR).
 */
export function ensureMatchTickerStarted() {
  if (process.env.DISABLE_MATCH_TICKER === '1') {
    return
  }

  const globalTicker = globalThis as unknown as GlobalTicker
  const now = Date.now()
  const last = globalTicker.__pongLastTickAt ?? 0
  const alive =
    globalTicker.__pongMatchTickerStarted &&
    Boolean(globalTicker.__pongTickerTimer) &&
    now - last < STALE_MS

  if (alive) {
    return
  }

  if (globalTicker.__pongTickerTimer) {
    clearTimeout(globalTicker.__pongTickerTimer)
  }

  const gen = (globalTicker.__pongTickerGen ?? 0) + 1
  globalTicker.__pongTickerGen = gen
  globalTicker.__pongMatchTickerStarted = true
  globalTicker.__pongPurgeCounter = 0
  globalTicker.__pongNextTickAt = now + TICK_MS
  globalTicker.__pongLastTickAt = now

  const loop = () => {
    if (globalTicker.__pongTickerGen !== gen) {
      return
    }
    const started = Date.now()
    globalTicker.__pongLastTickAt = started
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
      if (globalTicker.__pongTickerGen !== gen) {
        return
      }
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
