import { leaveMatchmaking } from '@/lib/server/games/matchmaking'
import { clearPresence } from '@/lib/server/presence/store'
import { matchStore } from '@/lib/server/game-engine/store'

/** Nettoyage mémoire process après suppression / blocage d’un joueur. */
export function purgeUserRuntime(userId: string) {
  leaveMatchmaking(userId)
  clearPresence(userId)
  for (const match of matchStore.list()) {
    if (match.left.userId === userId || match.right.userId === userId) {
      matchStore.remove(match.id)
    }
  }
}
