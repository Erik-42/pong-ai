export type GameMode = 'player-vs-player' | 'player-vs-ai' | 'ai-vs-ai' | 'ai-auto'
export type GameStatus = 'waiting' | 'playing' | 'finished'
export type PlayerSide = 'left' | 'right'
export type AIType = 'random' | 'chaser' | 'predictive' | 'perfect'
export type PlayerKind = 'human' | 'ai'

export interface BallState {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
}

export interface PaddleState {
  y: number
  width: number
  height: number
  speed: number
}

export interface ScoreState {
  left: number
  right: number
}

export interface InputState {
  up: boolean
  down: boolean
  /** Position Y client (humain) — source de vérité pour la collision. */
  paddleY?: number
}

export interface SideConfig {
  kind: PlayerKind
  aiType?: AIType
  userId?: string
  username?: string
}

export interface MatchConfig {
  id: string
  mode: GameMode
  width: number
  height: number
  maxScore: number
  left: SideConfig
  right: SideConfig
}

export interface MatchRuntimeState {
  id: string
  mode: GameMode
  status: GameStatus
  width: number
  height: number
  ball: BallState
  paddles: {
    left: PaddleState
    right: PaddleState
  }
  score: ScoreState
  inputs: {
    left: InputState
    right: InputState
  }
  left: SideConfig
  right: SideConfig
  winner: PlayerSide | null
  startedAt: number
  updatedAt: number
  /**
   * Révision monotone (incrémentée à chaque persist).
   * Empêche un snapshot stale d’écraser un état plus récent (Vercel multi-lambda).
   */
  rev?: number
  /** Nombre de ticks physiques simulés (CAS anti-recul de balle). */
  simTicks?: number
  /** Dernier GET / polling client — pour purger les parties abandonnées. */
  lastSpectatorAt: number
  /** Horodatage avant lequel la balle ne bouge pas (compte à rebours). */
  startsAt?: number
  /** True une fois le compte à rebours armé pour le client (évite double réarmement). */
  prepReady?: boolean
  /** Ms restantes avant le coup d’envoi (relatif, anti-décalage d’horloge client). */
  countdownRemainingMs?: number
  maxScore: number
  /** Renvois raquette dans le rallye en cours (reset à chaque point). */
  rallyHits: number
  /** Palier de difficulté progressive (0 = vitesse / taille initiales). */
  paceLevel: number
}
