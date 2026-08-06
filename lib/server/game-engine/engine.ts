import { PONG_PACE } from '@/lib/game-pace'
import { getAIMove } from '@/lib/server/ai/registry'
import type {
  MatchConfig,
  MatchRuntimeState,
  PlayerSide,
} from '@/lib/server/game-engine/types'

export class GameEngine {
  createMatch(config: MatchConfig): MatchRuntimeState {
    const now = Date.now()
    return {
      id: config.id,
      mode: config.mode,
      status: 'waiting',
      width: config.width,
      height: config.height,
      ball: {
        x: config.width / 2,
        y: config.height / 2,
        vx: Math.random() > 0.5 ? PONG_PACE.ballInitialVx : -PONG_PACE.ballInitialVx,
        vy: Math.random() > 0.5 ? PONG_PACE.ballInitialVy : -PONG_PACE.ballInitialVy,
        radius: 8,
      },
      paddles: {
        left: {
          y: config.height / 2 - 50,
          width: 12,
          height: 100,
          speed: PONG_PACE.paddleSpeed,
        },
        right: {
          y: config.height / 2 - 50,
          width: 12,
          height: 100,
          speed: PONG_PACE.paddleSpeed,
        },
      },
      score: { left: 0, right: 0 },
      inputs: {
        left: { up: false, down: false },
        right: { up: false, down: false },
      },
      left: config.left,
      right: config.right,
      winner: null,
      startedAt: now,
      updatedAt: now,
      lastSpectatorAt: now,
      startsAt: now + 3000,
      maxScore: config.maxScore,
    }
  }

  applyInput(
    state: MatchRuntimeState,
    side: PlayerSide,
    input: { up: boolean; down: boolean }
  ) {
    if (state.status === 'finished') {
      return
    }
    state.inputs[side] = input
    state.updatedAt = Date.now()
  }

  tick(state: MatchRuntimeState) {
    if (state.status === 'finished') {
      return state
    }

    if (state.status === 'waiting') {
      // Raquettes mobiles en lobby ; la balle attend le 2ᵉ joueur.
      this.updatePaddles(state)
      state.updatedAt = Date.now()
      return state
    }

    state.status = 'playing'
    this.updateAIMoves(state)
    this.updatePaddles(state)

    // Compte à rebours : paddles OK, balle figée
    if (state.startsAt && Date.now() < state.startsAt) {
      state.updatedAt = Date.now()
      return state
    }

    this.updateBall(state)
    state.updatedAt = Date.now()
    return state
  }

  private updateAIMoves(state: MatchRuntimeState) {
    const sideConfigs: Array<PlayerSide> = ['left', 'right']
    sideConfigs.forEach((side) => {
      const config = state[side]
      if (config.kind !== 'ai' || !config.aiType) {
        return
      }

      const paddle = state.paddles[side]
      const targetX = side === 'left' ? 12 : state.width - 12
      const direction = getAIMove(config.aiType, {
        ball: state.ball,
        paddle,
        canvasHeight: state.height,
        targetX,
      })

      state.inputs[side].up = direction < 0
      state.inputs[side].down = direction > 0
    })
  }

  private updatePaddles(state: MatchRuntimeState) {
    ;(['left', 'right'] as const).forEach((side) => {
      const paddle = state.paddles[side]
      const input = state.inputs[side]
      let delta = 0
      if (input.up) {
        delta = -paddle.speed
      } else if (input.down) {
        delta = paddle.speed
      }
      paddle.y = Math.max(0, Math.min(state.height - paddle.height, paddle.y + delta))
    })
  }

  private updateBall(state: MatchRuntimeState) {
    state.ball.x += state.ball.vx
    state.ball.y += state.ball.vy

    if (
      state.ball.y - state.ball.radius <= 0 ||
      state.ball.y + state.ball.radius >= state.height
    ) {
      state.ball.vy *= -1
    }

    this.handlePaddleCollision(state, 'left')
    this.handlePaddleCollision(state, 'right')
    this.handleScore(state)
  }

  private handlePaddleCollision(state: MatchRuntimeState, side: PlayerSide) {
    const paddleX = side === 'left' ? 12 : state.width - 24
    const paddle = state.paddles[side]
    const inY =
      state.ball.y >= paddle.y && state.ball.y <= paddle.y + paddle.height

    if (side === 'left') {
      const hitsX = state.ball.x - state.ball.radius <= paddleX + paddle.width
      if (hitsX && inY && state.ball.vx < 0) {
        state.ball.vx *= -1
      }
    } else {
      const hitsX = state.ball.x + state.ball.radius >= paddleX
      if (hitsX && inY && state.ball.vx > 0) {
        state.ball.vx *= -1
      }
    }
  }

  private handleScore(state: MatchRuntimeState) {
    if (state.ball.x < 0) {
      state.score.right += 1
      this.resetBall(state, -1)
    } else if (state.ball.x > state.width) {
      state.score.left += 1
      this.resetBall(state, 1)
    }

    if (state.score.left >= state.maxScore) {
      state.status = 'finished'
      state.winner = 'left'
    }
    if (state.score.right >= state.maxScore) {
      state.status = 'finished'
      state.winner = 'right'
    }
  }

  private resetBall(state: MatchRuntimeState, toward: number) {
    state.ball.x = state.width / 2
    state.ball.y = state.height / 2
    state.ball.vx = PONG_PACE.ballServeVx * toward
    state.ball.vy =
      Math.random() > 0.5 ? PONG_PACE.ballServeVy : -PONG_PACE.ballServeVy
  }
}
