import { matchStore } from '@/lib/server/game-engine/store'
import { broadcastMatchUpdate } from '@/lib/server/realtime/pusher-server'
import { persistFinishedMatch } from '@/lib/server/games/persist-match'

/** Boucle serveur : physique + persistance fin de partie + realtime. */
export async function tickMatch(gameId: string): Promise<void> {
  const live = matchStore.tick(gameId)
  if (!live) {
    return
  }

  if (live.status === 'finished') {
    await persistFinishedMatch(live)
  }

  await broadcastMatchUpdate(gameId, { match: live })
}
