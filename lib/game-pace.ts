/**
 * Rythme de jeu rétro mais jouable (60 ticks/s serveur / ~60 fps local).
 * Traversée horizontale (~800 px) en ~3–4 s.
 */
export const PONG_PACE = {
  ballInitialVx: 3.4,
  ballInitialVy: 2.4,
  ballServeVx: 3.4,
  ballServeVy: 2.4,
  paddleSpeed: 6.2,
} as const

/** Compte à rebours avant le lancement de la balle (tous modes). */
export const MATCH_COUNTDOWN_MS = 3000
