/**
 * Vitesses type **Pong Atari (1972)** : balle très lente, raquettes calmes.
 * Calibré pour **~60** ticks/s (serveur) ou **~60** images/s (canvas local).
 *
 * Ordre de grandeur : traversée horizontale du terrain (~800 px) en **~15–18 s**
 * à ~60 ticks/s (sensation très proche du Pong borne 1972).
 */
export const PONG_PACE = {
  ballInitialVx: 0.78,
  ballInitialVy: 0.56,
  ballServeVx: 0.78,
  ballServeVy: 0.56,
  paddleSpeed: 1.55,
} as const
