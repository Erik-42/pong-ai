/** Nom du channel Pusher pour un match live. */
export function matchChannelName(matchId: string) {
  return `match-${matchId}`
}

/** Événement diffusé à chaque mise à jour d’état (serveur ↔ client). */
export const MATCH_STATE_EVENT = 'state:update' as const
