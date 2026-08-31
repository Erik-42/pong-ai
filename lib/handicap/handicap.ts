/** Identifiants des rampes de difficulté en rallye (extensible). */
export type HandicapId = 'handicap_0'

export type RallyHandicapConfig = {
  id: HandicapId
  /** Renvois raquette avant un palier de difficulté. */
  hitsPerStep: number
  /** Multiplicateur |vx|/|vy| à chaque palier. */
  ballSpeedMultiplier: number
  /** Facteur hauteur raquette à chaque palier (avant plancher). */
  paddleShrinkMultiplier: number
  /** Plancher hauteur raquette (fraction de la hauteur initiale). */
  minPaddleHeightRatio: number
}

/**
 * Première rampe : accélération progressive de la balle et rétrécissement
 * des raquettes jusqu’au plancher, puis accélération seule.
 */
export const HANDICAP_0: RallyHandicapConfig = {
  id: 'handicap_0',
  hitsPerStep: 2,
  ballSpeedMultiplier: 1.12,
  paddleShrinkMultiplier: 0.85,
  minPaddleHeightRatio: 1 / 3,
} as const

export const RALLY_HANDICAPS: Record<HandicapId, RallyHandicapConfig> = {
  handicap_0: HANDICAP_0,
}

export const DEFAULT_RALLY_HANDICAP_ID: HandicapId = 'handicap_0'

export function getRallyHandicap(
  id: HandicapId = DEFAULT_RALLY_HANDICAP_ID
): RallyHandicapConfig {
  return RALLY_HANDICAPS[id]
}
