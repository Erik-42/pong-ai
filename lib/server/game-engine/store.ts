import { GameEngine } from '@/lib/server/game-engine/engine'
import { startMatchCountdown } from '@/lib/server/game-engine/countdown'
import type {
  AIType,
  GameMode,
  MatchRuntimeState,
  PlayerSide,
  PlayerKind,
} from '@/lib/server/game-engine/types'

interface CreateMatchPayload {
  id: string
  mode: GameMode
  leftKind: PlayerKind
  rightKind: PlayerKind
  leftAiType?: AIType
  rightAiType?: AIType
  leftUserId?: string
  rightUserId?: string
  leftUsername?: string
  rightUsername?: string
}

class MatchStore {
  private engine = new GameEngine()
  private matches = new Map<string, MatchRuntimeState>()

  create(payload: CreateMatchPayload) {
    const match = this.engine.createMatch({
      id: payload.id,
      mode: payload.mode,
      width: 800,
      height: 600,
      maxScore: 7,
      left: {
        kind: payload.leftKind,
        aiType: payload.leftAiType,
        userId: payload.leftUserId,
        username: payload.leftUsername,
      },
      right: {
        kind: payload.rightKind,
        aiType: payload.rightAiType,
        userId: payload.rightUserId,
        username: payload.rightUsername,
      },
    })

    if (payload.mode === 'player-vs-player') {
      match.status = 'waiting'
      // Compte à rebours seulement quand les 2 joueurs sont prêts.
      match.startsAt = undefined
      match.prepReady = false
    } else {
      match.status = 'playing'
      // startsAt déjà posé ; armé à la 1ʳᵉ synchro client (getGameById).
      match.prepReady = false
      match.startsAt = undefined
      match.countdownRemainingMs = 0
    }

    this.matches.set(match.id, match)
    return match
  }

  list() {
    return Array.from(this.matches.values())
  }

  get(id: string) {
    return this.matches.get(id)
  }

  /** Réinjecte un snapshot (hydratation Postgres / Redis). */
  restore(match: MatchRuntimeState) {
    this.matches.set(match.id, match)
    return match
  }

  join(id: string, side: PlayerSide, userId: string, username?: string) {
    const match = this.matches.get(id)
    if (!match || match.status === 'finished') {
      return null
    }

    if (match.mode !== 'player-vs-player') {
      return null
    }

    if (match[side].kind !== 'human' || match[side].userId) {
      return null
    }

    match[side].userId = userId
    if (username) {
      match[side].username = username
    }
    match.updatedAt = Date.now()

    if (match.left.userId && match.right.userId) {
      match.status = 'playing'
      startMatchCountdown(match)
    }

    return match
  }

  /** Annule un join en mémoire si la persistance a échoué (ex. place déjà prise en base). */
  revertJoin(id: string, side: PlayerSide) {
    const match = this.matches.get(id)
    if (!match || match.mode !== 'player-vs-player') {
      return
    }
    if (match[side].kind === 'human') {
      match[side].userId = undefined
      match[side].username = undefined
    }
    if (!match.left.userId || !match.right.userId) {
      match.status = 'waiting'
    }
    match.updatedAt = Date.now()
  }

  applyInput(
    id: string,
    side: PlayerSide,
    input: { up: boolean; down: boolean; paddleY?: number }
  ) {
    const match = this.matches.get(id)
    if (!match) {
      return null
    }
    this.engine.applyInput(match, side, input)
    return match
  }

  tick(id: string) {
    const match = this.matches.get(id)
    if (!match) {
      return null
    }
    return this.engine.tick(match)
  }

  remove(id: string) {
    return this.matches.delete(id)
  }
}

const globalStore = globalThis as unknown as { matchStore?: MatchStore }

export const matchStore = globalStore.matchStore ?? new MatchStore()

if (!globalStore.matchStore) {
  globalStore.matchStore = matchStore
}
