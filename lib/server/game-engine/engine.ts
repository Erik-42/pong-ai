import { MATCH_COUNTDOWN_MS, PONG_PACE } from '@/lib/game-pace'
import { getAIMove } from '@/lib/server/ai/registry'
import {
  isMatchCountdownPending,
  refreshCountdownRemaining,
} from '@/lib/server/game-engine/countdown'
import type {
  MatchConfig,
  MatchRuntimeState,
  PlayerSide,
} from '@/lib/server/game-engine/types'

/** Marge Y pour compenser la latence d’input (évite les « rasages » qui marquent). */
const PADDLE_HIT_Y_MARGIN = 12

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
      // Figé jusqu’à la 1ʳᵉ synchro client (armMatchCountdown).
      startsAt: undefined,
      prepReady: false,
      countdownRemainingMs: 0,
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
      this.updatePaddles(state)
      state.updatedAt = Date.now()
      refreshCountdownRemaining(state)
      return state
    }

    state.status = 'playing'

    // Pendant le 3-2-1 : balle et IA figées ; les humains peuvent se placer.
    if (isMatchCountdownPending(state)) {
      this.updatePaddles(state)
      refreshCountdownRemaining(state)
      state.updatedAt = Date.now()
      return state
    }

    this.updateAIMoves(state)
    this.updatePaddles(state)
    this.updateBall(state)
    state.updatedAt = Date.now()
    refreshCountdownRemaining(state)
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
    const prevX = state.ball.x
    state.ball.x += state.ball.vx
    state.ball.y += state.ball.vy

    if (state.ball.y - state.ball.radius <= 0) {
      state.ball.y = state.ball.radius
      state.ball.vy = Math.abs(state.ball.vy)
    } else if (state.ball.y + state.ball.radius >= state.height) {
      state.ball.y = state.height - state.ball.radius
      state.ball.vy = -Math.abs(state.ball.vy)
    }

    this.handlePaddleCollision(state, 'left', prevX)
    this.handlePaddleCollision(state, 'right', prevX)
    this.handleScore(state)
  }

  private handlePaddleCollision(
    state: MatchRuntimeState,
    side: PlayerSide,
    prevX: number
  ) {
    const paddle = state.paddles[side]
    const paddleLeft = side === 'left' ? 12 : state.width - 12 - paddle.width
    const paddleRight = paddleLeft + paddle.width
    const r = state.ball.radius
    const ball = state.ball

    const padTop = paddle.y - PADDLE_HIT_Y_MARGIN
    const padBottom = paddle.y + paddle.height + PADDLE_HIT_Y_MARGIN
    const inY = ball.y >= padTop && ball.y <= padBottom
    if (!inY) {
      return
    }

    if (side === 'left') {
      // Tolérant : dès que la face est atteinte / dépassée en allant à gauche,
      // on renvoie vers la droite (évite le tunnel si un tick est sauté).
      if (
        ball.vx < 0 &&
        ball.x - r <= paddleRight &&
        prevX + r >= paddleLeft - Math.abs(ball.vx)
      ) {
        ball.vx = Math.abs(ball.vx)
        ball.x = paddleRight + r
        this.applyPaddleEnglish(ball, paddle)
      }
    } else {
      // Idem raquette droite — critique en JvIA quand le joueur choisit ce côté.
      if (
        ball.vx > 0 &&
        ball.x + r >= paddleLeft &&
        prevX - r <= paddleRight + Math.abs(ball.vx)
      ) {
        ball.vx = -Math.abs(ball.vx)
        ball.x = paddleLeft - r
        this.applyPaddleEnglish(ball, paddle)
      }
    }
  }

  /** Légère variation d’angle selon le point d’impact (évite les échanges plats). */
  private applyPaddleEnglish(
    ball: MatchRuntimeState['ball'],
    paddle: MatchRuntimeState['paddles']['left']
  ) {
    const relative = (ball.y - paddle.y) / paddle.height
    const clamped = Math.max(0, Math.min(1, relative))
    const spin = (clamped - 0.5) * 2 // -1 .. 1
    const base = Math.max(Math.abs(ball.vy), PONG_PACE.ballInitialVy * 0.6)
    ball.vy = spin * base * 1.35
    if (Math.abs(ball.vy) < 0.8) {
      ball.vy = ball.vy < 0 ? -0.8 : 0.8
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
