import { PADDLE_BASE_HEIGHT, PONG_PACE } from '@/lib/game-pace'
import { DEFAULT_RALLY_HANDICAP_ID } from '@/lib/handicap/handicap'
import { COURT_PAD_X, COURT_PAD_Y, COURT_WALL_Y } from '@/lib/court-layout'
import { getAIMove } from '@/lib/server/ai/registry'
import {
  isMatchCountdownPending,
  refreshCountdownRemaining,
} from '@/lib/server/game-engine/countdown'
import {
  clampBallVy,
  onPaddleHit,
  resetRallyPace,
} from '@/lib/server/game-engine/rally-pace'
import type {
  MatchConfig,
  MatchRuntimeState,
  PlayerSide,
} from '@/lib/server/game-engine/types'

/** Marge Y collision (epsilon anti-trou aux coins, pas une « aide »). */
const PADDLE_HIT_Y_MARGIN = 2
/** Marge Y pour sauvetage tardif (input réseau en retard). */
const PADDLE_LATE_SAVE_Y_MARGIN = 10
/** Marge X (0 : le balayage AABB + rayon gère déjà le contact). */
const PADDLE_HIT_X_MARGIN = 0
/** Ticks d’attente avant de valider un but (laisse arriver paddleY ~130 ms). */
const GOAL_GRACE_TICKS = 8

type PaddleYSnapshot = { left: number; right: number }

type PendingGoal = {
  /** Côté qui a laissé passer la balle (defend). */
  defender: PlayerSide
  ballY: number
  ticksLeft: number
}

export class GameEngine {
  /** Buts en attente de paddleY tardif (par id de match). */
  private pendingGoals = new Map<string, PendingGoal>()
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
          y: config.height / 2 - PADDLE_BASE_HEIGHT / 2,
          width: 12,
          height: PADDLE_BASE_HEIGHT,
          speed: PONG_PACE.paddleSpeed,
        },
        right: {
          y: config.height / 2 - PADDLE_BASE_HEIGHT / 2,
          width: 12,
          height: PADDLE_BASE_HEIGHT,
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
      startsAt: undefined,
      prepReady: false,
      countdownRemainingMs: 0,
      maxScore: config.maxScore,
      rallyHandicapId: DEFAULT_RALLY_HANDICAP_ID,
      rallyHits: 0,
      handicapLevel: 0,
    }
  }

  applyInput(
    state: MatchRuntimeState,
    side: PlayerSide,
    input: { up: boolean; down: boolean; paddleY?: number }
  ) {
    if (state.status === 'finished') {
      return
    }
    const prev = state.inputs[side]
    state.inputs[side] = {
      up: input.up,
      down: input.down,
      paddleY:
        typeof input.paddleY === 'number' && Number.isFinite(input.paddleY)
          ? input.paddleY
          : prev.paddleY,
    }
    // Snap immédiat pour la collision du tick.
    if (typeof input.paddleY === 'number' && Number.isFinite(input.paddleY)) {
      const paddle = state.paddles[side]
      paddle.y = Math.max(
        COURT_PAD_Y,
        Math.min(state.height - paddle.height - COURT_PAD_Y, input.paddleY)
      )
      // Sauvetage uniquement pendant la grâce de but (pas en approche).
      if (state.status === 'playing' && state[side].kind === 'human') {
        this.tryInputPaddleSave(state, side)
      }
    }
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

    if (isMatchCountdownPending(state)) {
      this.updatePaddles(state)
      refreshCountdownRemaining(state)
      state.updatedAt = Date.now()
      return state
    }

    const prevPaddleY: PaddleYSnapshot = {
      left: state.paddles.left.y,
      right: state.paddles.right.y,
    }
    this.updateAIMoves(state)
    this.updatePaddles(state)

    // Fenêtre de grâce : ne pas avancer la balle tant qu’un but est en attente.
    if (this.pendingGoals.has(state.id)) {
      this.resolvePendingGoal(state)
      state.updatedAt = Date.now()
      refreshCountdownRemaining(state)
      return state
    }

    this.updateBall(state, prevPaddleY)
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
      const targetX = side === 'left' ? COURT_PAD_X : state.width - COURT_PAD_X
      const direction = getAIMove(
        config.aiType,
        {
          ball: state.ball,
          paddle,
          canvasHeight: state.height,
          targetX,
        },
        { demoChaos: state.mode === 'ai-auto' }
      )

      state.inputs[side].up = direction < 0
      state.inputs[side].down = direction > 0
    })
  }

  private updatePaddles(state: MatchRuntimeState) {
    ;(['left', 'right'] as const).forEach((side) => {
      const paddle = state.paddles[side]
      const input = state.inputs[side]

      // Humain avec Y client : on suit l’affichage local (plus de décalage collision).
      if (
        state[side].kind === 'human' &&
        typeof input.paddleY === 'number' &&
        Number.isFinite(input.paddleY)
      ) {
        paddle.y = Math.max(
          COURT_PAD_Y,
          Math.min(state.height - paddle.height - COURT_PAD_Y, input.paddleY)
        )
        return
      }

      let delta = 0
      if (input.up) {
        delta = -paddle.speed
      } else if (input.down) {
        delta = paddle.speed
      }
      paddle.y = Math.max(
        COURT_PAD_Y,
        Math.min(state.height - paddle.height - COURT_PAD_Y, paddle.y + delta)
      )
    })
  }

  private updateBall(state: MatchRuntimeState, prevPaddleY: PaddleYSnapshot) {
    const prevX = state.ball.x
    const prevY = state.ball.y
    state.ball.x += state.ball.vx
    state.ball.y += state.ball.vy

    if (state.ball.y - state.ball.radius <= COURT_WALL_Y) {
      state.ball.y = COURT_WALL_Y + state.ball.radius
      state.ball.vy = Math.abs(state.ball.vy)
    } else if (state.ball.y + state.ball.radius >= state.height - COURT_WALL_Y) {
      state.ball.y = state.height - COURT_WALL_Y - state.ball.radius
      state.ball.vy = -Math.abs(state.ball.vy)
    }

    this.handlePaddleCollision(state, 'left', prevX, prevY, prevPaddleY.left)
    this.handlePaddleCollision(state, 'right', prevX, prevY, prevPaddleY.right)
    this.handleScore(state)
  }

  /**
   * Collision balayée : volume balle (prev→cur) ∩ volume raquette (prevY→curY).
   * Évite les trous selon l’angle d’impact et le déplacement de la raquette.
   */
  private handlePaddleCollision(
    state: MatchRuntimeState,
    side: PlayerSide,
    prevBallX: number,
    prevBallY: number,
    _prevPaddleY: number
  ) {
    const paddle = state.paddles[side]
    const paddleLeft =
      side === 'left' ? COURT_PAD_X : state.width - COURT_PAD_X - paddle.width
    const paddleRight = paddleLeft + paddle.width
    const hitLeft = paddleLeft - PADDLE_HIT_X_MARGIN
    const hitRight = paddleRight + PADDLE_HIT_X_MARGIN
    const r = state.ball.radius
    const ball = state.ball

    // Position courante uniquement : un sweep Y avec paddleY client
    // (téléport) créait un « mur » vertical et faisait rebondir trop tôt.
    const padY0 = paddle.y - PADDLE_HIT_Y_MARGIN
    const padY1 = paddle.y + paddle.height + PADDLE_HIT_Y_MARGIN

    const ballX0 = Math.min(prevBallX, ball.x) - r
    const ballX1 = Math.max(prevBallX, ball.x) + r
    const ballY0 = Math.min(prevBallY, ball.y) - r
    const ballY1 = Math.max(prevBallY, ball.y) + r

    const aabbOverlap =
      ballX0 <= hitRight &&
      ballX1 >= hitLeft &&
      ballY0 <= padY1 &&
      ballY1 >= padY0

    if (!aabbOverlap) {
      return
    }

    if (side === 'left') {
      // Ignore si la balle s’éloigne clairement vers la droite.
      if (ball.vx > 0 && ball.x >= prevBallX) {
        return
      }
      ball.vx = Math.abs(
        Math.max(Math.abs(ball.vx), PONG_PACE.ballInitialVx * 0.85)
      )
      ball.x = paddleRight + r + 0.5
      this.handlePaddleReturn(state, paddle, prevBallY)
      return
    }

    // Raquette droite
    if (ball.vx < 0 && ball.x <= prevBallX) {
      return
    }
    ball.vx = -Math.abs(
      Math.max(Math.abs(ball.vx), PONG_PACE.ballInitialVx * 0.85)
    )
    ball.x = paddleLeft - r - 0.5
    this.handlePaddleReturn(state, paddle, prevBallY)
  }

  private handlePaddleReturn(
    state: MatchRuntimeState,
    paddle: MatchRuntimeState['paddles']['left'],
    hitY: number
  ) {
    onPaddleHit(state)
    this.applyPaddleEnglish(state.ball, paddle, hitY, state.handicapLevel)
  }

  private applyPaddleEnglish(
    ball: MatchRuntimeState['ball'],
    paddle: MatchRuntimeState['paddles']['left'],
    hitY: number,
    handicapLevel: number
  ) {
    const relative = (hitY - paddle.y) / paddle.height
    const clamped = Math.max(0, Math.min(1, relative))
    const spin = (clamped - 0.5) * 2
    ball.vy += spin * 0.9
    ball.vy = clampBallVy(ball.vy, handicapLevel)
  }

  private handleScore(state: MatchRuntimeState) {
    if (state.ball.x < 0) {
      if (this.tryLatePaddleSave(state, 'left')) {
        return
      }
      this.armPendingGoal(state, 'left')
      return
    }
    if (state.ball.x > state.width) {
      if (this.tryLatePaddleSave(state, 'right')) {
        return
      }
      this.armPendingGoal(state, 'right')
    }
  }

  private armPendingGoal(state: MatchRuntimeState, defender: PlayerSide) {
    const defenderIsHuman = state[defender].kind === 'human'
    if (!defenderIsHuman) {
      this.commitGoal(state, defender)
      return
    }

    this.pendingGoals.set(state.id, {
      defender,
      ballY: state.ball.y,
      ticksLeft: GOAL_GRACE_TICKS,
    })
    // Figé juste derrière la ligne — le client voit un court gel, pas un point immédiat.
    if (defender === 'left') {
      state.ball.x = -state.ball.radius
      state.ball.vx = -Math.abs(state.ball.vx) || -PONG_PACE.ballInitialVx
    } else {
      state.ball.x = state.width + state.ball.radius
      state.ball.vx = Math.abs(state.ball.vx) || PONG_PACE.ballInitialVx
    }
  }

  private resolvePendingGoal(state: MatchRuntimeState) {
    const pending = this.pendingGoals.get(state.id)
    if (!pending) {
      return
    }

    state.ball.y = pending.ballY
    if (this.bounceIfPaddleCoversBall(
      state,
      pending.defender,
      PADDLE_LATE_SAVE_Y_MARGIN,
      true,
      true
    )) {
      this.pendingGoals.delete(state.id)
      return
    }

    pending.ticksLeft -= 1
    if (pending.ticksLeft <= 0) {
      this.pendingGoals.delete(state.id)
      this.commitGoal(state, pending.defender)
    }
  }

  private commitGoal(state: MatchRuntimeState, defender: PlayerSide) {
    if (defender === 'left') {
      state.score.right += 1
      this.resetBall(state, -1)
    } else {
      state.score.left += 1
      this.resetBall(state, 1)
    }
    this.applyWinCheck(state)
  }

  private applyWinCheck(state: MatchRuntimeState) {
    if (state.score.left >= state.maxScore) {
      state.status = 'finished'
      state.winner = 'left'
      this.pendingGoals.delete(state.id)
    }
    if (state.score.right >= state.maxScore) {
      state.status = 'finished'
      state.winner = 'right'
      this.pendingGoals.delete(state.id)
    }
  }

  /** Sauvetage si la balle a dépassé la ligne mais chevauche encore la raquette. */
  private tryLatePaddleSave(state: MatchRuntimeState, side: PlayerSide) {
    return this.bounceIfPaddleCoversBall(
      state,
      side,
      PADDLE_LATE_SAVE_Y_MARGIN,
      true,
      false
    )
  }

  /**
   * Sauvetage uniquement si un but est en grâce (paddleY arrivé trop tard).
   * Pas de rebond « préventif » pendant l’approche.
   */
  private tryInputPaddleSave(state: MatchRuntimeState, side: PlayerSide) {
    if (isMatchCountdownPending(state)) {
      return false
    }

    const pending = this.pendingGoals.get(state.id)
    if (!pending || pending.defender !== side) {
      return false
    }

    state.ball.y = pending.ballY
    if (
      this.bounceIfPaddleCoversBall(
        state,
        side,
        PADDLE_LATE_SAVE_Y_MARGIN,
        true,
        true
      )
    ) {
      this.pendingGoals.delete(state.id)
      return true
    }
    return false
  }

  private bounceIfPaddleCoversBall(
    state: MatchRuntimeState,
    side: PlayerSide,
    yMargin: number,
    requirePastGoalLine: boolean,
    allowZeroVx: boolean
  ) {
    const paddle = state.paddles[side]
    const ball = state.ball
    const paddleLeft =
      side === 'left' ? COURT_PAD_X : state.width - COURT_PAD_X - paddle.width
    const paddleRight = paddleLeft + paddle.width

    if (requirePastGoalLine) {
      if (side === 'left' && ball.x >= 0) {
        return false
      }
      if (side === 'right' && ball.x <= state.width) {
        return false
      }
    }

    const inY =
      ball.y + ball.radius >= paddle.y - yMargin &&
      ball.y - ball.radius <= paddle.y + paddle.height + yMargin
    if (!inY) {
      return false
    }

    if (side === 'left') {
      if (ball.vx > 0 || (!allowZeroVx && ball.vx === 0)) {
        return false
      }
      ball.vx = Math.abs(
        Math.max(Math.abs(ball.vx) || PONG_PACE.ballInitialVx, PONG_PACE.ballInitialVx * 0.85)
      )
      ball.x = paddleRight + ball.radius + 0.5
    } else {
      if (ball.vx < 0 || (!allowZeroVx && ball.vx === 0)) {
        return false
      }
      ball.vx = -Math.abs(
        Math.max(Math.abs(ball.vx) || PONG_PACE.ballInitialVx, PONG_PACE.ballInitialVx * 0.85)
      )
      ball.x = paddleLeft - ball.radius - 0.5
    }
    this.handlePaddleReturn(state, paddle, ball.y)
    return true
  }

  private resetBall(state: MatchRuntimeState, toward: number) {
    resetRallyPace(state)
    state.ball.x = state.width / 2
    state.ball.y = state.height / 2
    state.ball.vx = PONG_PACE.ballServeVx * toward
    state.ball.vy =
      Math.random() > 0.5 ? PONG_PACE.ballServeVy : -PONG_PACE.ballServeVy
  }
}
