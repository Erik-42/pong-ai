import { GameEngine } from '@/lib/server/game-engine/engine'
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
      },
      right: {
        kind: payload.rightKind,
        aiType: payload.rightAiType,
        userId: payload.rightUserId,
      },
    })

    this.matches.set(match.id, match)
    return match
  }

  list() {
    return Array.from(this.matches.values())
  }

  get(id: string) {
    return this.matches.get(id)
  }

  join(id: string, side: PlayerSide, userId: string) {
    const match = this.matches.get(id)
    if (!match || match.status !== 'waiting') {
      return null
    }

    match[side].kind = 'human'
    match[side].userId = userId
    match.updatedAt = Date.now()
    return match
  }

  applyInput(id: string, side: PlayerSide, input: { up: boolean; down: boolean }) {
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
