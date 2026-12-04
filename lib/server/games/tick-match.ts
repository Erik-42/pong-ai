import { matchStore } from '@/lib/server/game-engine/store'
import {
  deleteLiveMatch,
  saveLiveMatch,
} from '@/lib/server/game-engine/live-persist'
import {
  broadcastMatchUpdate,
  pusherServer,
} from '@/lib/server/realtime/pusher-server'
import { persistFinishedMatch } from '@/lib/server/games/persist-match'

const BROADCAST_EVERY_N_TICKS = 2 // ~30 fps réseau (fluide, moins lourd sous charge)
/** Persist snapshot live ~10×/s (serverless multi-instances). */
const PERSIST_EVERY_N_TICKS = 6

const broadcastCounters = new Map<string, number>()
const persistCounters = new Map<string, number>()

/** Boucle serveur : physique synchrone ; broadcast / persist hors chemin critique. */
export function tickMatch(gameId: string): void {
  const live = matchStore.tick(gameId)
  if (!live) {
    return
  }

  if (live.status === 'finished') {
    void persistFinishedMatch(live).catch(() => {
      /* best-effort : le ticker ne doit pas planter */
    })
    void deleteLiveMatch(gameId)
    broadcastCounters.delete(gameId)
    persistCounters.delete(gameId)
    if (pusherServer) {
      void broadcastMatchUpdate(gameId, { match: live, finished: true }).catch(
        () => {
          /* Pusher optionnel */
        }
      )
    }
    return
  }

  const p = (persistCounters.get(gameId) ?? 0) + 1
  persistCounters.set(gameId, p)
  if (p % PERSIST_EVERY_N_TICKS === 0) {
    void saveLiveMatch(live)
  }

  if (!pusherServer) {
    return
  }

  const n = (broadcastCounters.get(gameId) ?? 0) + 1
  broadcastCounters.set(gameId, n)
  if (n % BROADCAST_EVERY_N_TICKS === 0) {
    void broadcastMatchUpdate(gameId, { match: live }).catch(() => {
      /* Pusher optionnel */
    })
  }
}
