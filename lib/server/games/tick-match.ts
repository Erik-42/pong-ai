import { matchStore } from '@/lib/server/game-engine/store'
import {
  broadcastMatchUpdate,
  pusherServer,
} from '@/lib/server/realtime/pusher-server'
import { persistFinishedMatch } from '@/lib/server/games/persist-match'

const BROADCAST_EVERY_N_TICKS = 2 // ~30 fps réseau (fluide, moins lourd sous charge)

const broadcastCounters = new Map<string, number>()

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
    broadcastCounters.delete(gameId)
    if (pusherServer) {
      void broadcastMatchUpdate(gameId, { match: live, finished: true }).catch(
        () => {
          /* Pusher optionnel */
        }
      )
    }
    return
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
