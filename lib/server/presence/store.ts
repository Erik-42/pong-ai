/**
 * Présence joueurs en mémoire (1 process Node).
 * TTL court : le client envoie un heartbeat périodique.
 */

export type PresenceEntry = {
  userId: string
  username: string
  lastSeenAt: number
}

const TTL_MS = 45_000

const globalPresence = globalThis as unknown as {
  presenceMap?: Map<string, PresenceEntry>
}

const presenceMap =
  globalPresence.presenceMap ?? new Map<string, PresenceEntry>()

if (!globalPresence.presenceMap) {
  globalPresence.presenceMap = presenceMap
}

function purgeStale(now = Date.now()) {
  for (const [id, entry] of presenceMap) {
    if (now - entry.lastSeenAt > TTL_MS) {
      presenceMap.delete(id)
    }
  }
}

export function touchPresence(userId: string, username: string) {
  presenceMap.set(userId, {
    userId,
    username,
    lastSeenAt: Date.now(),
  })
}

/** Retire un joueur de la présence (déconnexion / suppression de compte). */
export function clearPresence(userId: string) {
  presenceMap.delete(userId)
}

export function listOnlineUsers(): PresenceEntry[] {
  purgeStale()
  return Array.from(presenceMap.values()).sort((a, b) =>
    a.username.localeCompare(b.username, 'fr')
  )
}
