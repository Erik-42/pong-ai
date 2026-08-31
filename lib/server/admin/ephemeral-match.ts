/** Parties admin : mémoire seule, jamais en base / classement. */

const ephemeralIds = new Set<string>()

export function markEphemeralMatch(gameId: string) {
  ephemeralIds.add(gameId)
}

export function isEphemeralMatch(gameId: string): boolean {
  return ephemeralIds.has(gameId)
}

export function clearEphemeralMatch(gameId: string) {
  ephemeralIds.delete(gameId)
}
