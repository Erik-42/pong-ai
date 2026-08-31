/**
 * Rythme de jeu rétro mais jouable (60 ticks/s serveur / ~60 fps local).
 * Traversée horizontale (~800 px) en ~4–5 s en début de rallye.
 */
export const PONG_PACE = {
  ballInitialVx: 2.8,
  ballInitialVy: 2.0,
  ballServeVx: 2.8,
  ballServeVy: 2.0,
  paddleSpeed: 6.2,
} as const

/** Hauteur initiale des raquettes (px). */
export const PADDLE_BASE_HEIGHT = 100

/** Compte à rebours avant le lancement de la balle (tous modes). */
export const MATCH_COUNTDOWN_MS = 3000
