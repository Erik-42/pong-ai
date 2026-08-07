import type { MatchRuntimeState } from '@/lib/server/game-engine/types'
import { MATCH_COUNTDOWN_MS } from '@/lib/game-pace'
import { readInputForSide, type MatchKeys } from '@/components/PongGame/matchInput-PongGame'

const TICK_MS = 1000 / 60
const MAX_FRAME_DT_MS = 32
/** Extrapolation max (~750 ms) — couvre les ralentissements `next dev` / poll. */
const MAX_EXTRAPOLATE_FRAMES = 45
/** Au-delà : reset balle (but / téléport serveur) plutôt que blend. */
const HARD_SNAP_DIST_PX = 48

export type MatchFrameSampleOpts = {
  now: number
  dtMs: number
  humanSide: 'left' | 'right' | null
  soloHuman: boolean
  keys: MatchKeys
}

export type MatchFrameSmoother = {
  reset: () => void
  onSnapshot: (live: MatchRuntimeState) => void
  sample: (opts: MatchFrameSampleOpts) => MatchRuntimeState | null
  getHumanY: () => number | null
  getCountdownEndsAt: () => number | null
}

type PaddleSnapshot = {
  updatedAt: number
  leftY: number
  rightY: number
}

function clampPaddleY(y: number, paddle: { height: number }, height: number) {
  return Math.max(0, Math.min(height - paddle.height, y))
}

function ballSig(b: MatchRuntimeState['ball']) {
  return `${b.x.toFixed(2)}|${b.y.toFixed(2)}|${b.vx}|${b.vy}`
}

/**
 * Extrapolation balle ancrée sur les vrais changements de physique,
 * avec blend doux si l’écart au serveur est petit (évite les téléports).
 */
export function createMatchFrameSmoother(): MatchFrameSmoother {
  let latest: MatchRuntimeState | null = null
  let gameId = ''
  let humanY: number | null = null
  let humanSideBound: 'left' | 'right' | null = null
  let prevPaddle: PaddleSnapshot | null = null
  let snapLeftY = 0
  let snapRightY = 0
  let snapPaddleAt = 0
  let localCountdownEndsAt: number | null = null
  let countdownEpoch: number | null = null

  let ballX = 0
  let ballY = 0
  let ballVx = 0
  let ballVy = 0
  let ballRadius = 8
  let ballReceivedAt = 0
  let lastBallSig = ''

  const reset = () => {
    latest = null
    gameId = ''
    humanY = null
    humanSideBound = null
    prevPaddle = null
    snapLeftY = 0
    snapRightY = 0
    snapPaddleAt = 0
    localCountdownEndsAt = null
    countdownEpoch = null
    ballX = 0
    ballY = 0
    ballVx = 0
    ballVy = 0
    ballRadius = 8
    ballReceivedAt = 0
    lastBallSig = ''
  }

  const onSnapshot = (live: MatchRuntimeState) => {
    const now = Date.now()

    if (live.id !== gameId) {
      reset()
      gameId = live.id
      latest = live
      snapLeftY = live.paddles.left.y
      snapRightY = live.paddles.right.y
      snapPaddleAt = live.updatedAt
      ballX = live.ball.x
      ballY = live.ball.y
      ballVx = live.ball.vx
      ballVy = live.ball.vy
      ballRadius = live.ball.radius
      ballReceivedAt = now
      lastBallSig = ballSig(live.ball)
    } else {
      latest = live
    }

    if (
      live.prepReady &&
      live.startsAt !== undefined &&
      countdownEpoch !== live.startsAt
    ) {
      countdownEpoch = live.startsAt
      localCountdownEndsAt = Date.now() + MATCH_COUNTDOWN_MS
    }

    if (live.updatedAt !== snapPaddleAt) {
      if (snapPaddleAt > 0) {
        prevPaddle = {
          updatedAt: snapPaddleAt,
          leftY: snapLeftY,
          rightY: snapRightY,
        }
      }
      snapPaddleAt = live.updatedAt
      snapLeftY = live.paddles.left.y
      snapRightY = live.paddles.right.y
    }

    const sig = ballSig(live.ball)
    if (sig !== lastBallSig) {
      if (lastBallSig && ballReceivedAt > 0) {
        const elapsed = Math.max(0, now - ballReceivedAt)
        const frames = Math.min(elapsed / TICK_MS, MAX_EXTRAPOLATE_FRAMES)
        const predX = ballX + ballVx * frames
        const predY = ballY + ballVy * frames
        const dist = Math.hypot(live.ball.x - predX, live.ball.y - predY)
        // Rebond / renvoi : snap dur, sinon la balle repart loin de la raquette.
        const vxFlipped =
          Math.sign(live.ball.vx) !== Math.sign(ballVx) &&
          (ballVx !== 0 || live.ball.vx !== 0)
        if (vxFlipped || dist >= HARD_SNAP_DIST_PX) {
          ballX = live.ball.x
          ballY = live.ball.y
        } else {
          // Correction douce vers l’autorité serveur.
          ballX = predX + (live.ball.x - predX) * 0.4
          ballY = predY + (live.ball.y - predY) * 0.4
        }
      } else {
        ballX = live.ball.x
        ballY = live.ball.y
      }
      ballVx = live.ball.vx
      ballVy = live.ball.vy
      ballRadius = live.ball.radius
      ballReceivedAt = now
      lastBallSig = sig
    }
  }

  const remotePaddleY = (
    side: 'left' | 'right',
    live: MatchRuntimeState,
    now: number
  ) => {
    const currentY = live.paddles[side].y
    const prev = prevPaddle
    if (!prev || prev.updatedAt >= live.updatedAt) {
      return currentY
    }
    const duration = live.updatedAt - prev.updatedAt
    if (duration <= 0) {
      return currentY
    }
    const prevY = side === 'left' ? prev.leftY : prev.rightY
    const elapsedFromPrev = Math.max(0, now - prev.updatedAt)
    if (elapsedFromPrev <= duration) {
      const alpha = Math.min(1, elapsedFromPrev / duration)
      return prevY + (currentY - prevY) * alpha
    }
    const velocity = (currentY - prevY) / duration
    const ahead = Math.min(Math.max(0, now - live.updatedAt), TICK_MS * 3)
    return clampPaddleY(
      currentY + velocity * ahead,
      live.paddles[side],
      live.height
    )
  }

  const sample = (opts: MatchFrameSampleOpts): MatchRuntimeState | null => {
    if (!latest) {
      return null
    }
    const live = latest
    const dtMs = Math.min(Math.max(opts.dtMs, 0), MAX_FRAME_DT_MS)

    const paddles = {
      left: { ...live.paddles.left },
      right: { ...live.paddles.right },
    }

    ;(['left', 'right'] as const).forEach((side) => {
      if (opts.humanSide === side) {
        if (humanY === null || humanSideBound !== side) {
          humanY = live.paddles[side].y
        }
        humanSideBound = side
        if (dtMs > 0) {
          const { up, down } = readInputForSide(
            side,
            opts.keys,
            opts.soloHuman
          )
          const step = paddles[side].speed * (dtMs / TICK_MS)
          let y = humanY
          if (up && !down) {
            y -= step
          } else if (down && !up) {
            y += step
          }
          humanY = clampPaddleY(y, paddles[side], live.height)
        }
        paddles[side].y = humanY
        return
      }
      paddles[side].y = remotePaddleY(side, live, opts.now)
    })

    const countdownActive =
      localCountdownEndsAt !== null && opts.now < localCountdownEndsAt
    const waitingStart =
      live.startsAt !== undefined &&
      localCountdownEndsAt === null &&
      opts.now < live.startsAt

    if (
      live.status !== 'playing' ||
      !live.prepReady ||
      countdownActive ||
      waitingStart
    ) {
      if (countdownActive) {
        return {
          ...live,
          ball: {
            ...live.ball,
            x: live.width / 2,
            y: live.height / 2,
          },
          paddles,
        }
      }
      return { ...live, paddles }
    }

    const elapsed = Math.max(0, opts.now - ballReceivedAt)
    const frames = Math.min(elapsed / TICK_MS, MAX_EXTRAPOLATE_FRAMES)
    let x = ballX + ballVx * frames
    let y = ballY + ballVy * frames
    let vy = ballVy

    if (y < ballRadius) {
      y = ballRadius
      vy = Math.abs(vy)
    } else if (y > live.height - ballRadius) {
      y = live.height - ballRadius
      vy = -Math.abs(vy)
    }

    // Ne pas traverser la face des raquettes en extrapolation si le contact
    // Y est plausible (sinon la balle « rebondit » trop tôt à l’écran).
    const leftFace = 12 + paddles.left.width + ballRadius + 0.5
    const rightFace =
      live.width - 12 - paddles.right.width - ballRadius - 0.5
    const coversY = (
      paddle: { y: number; height: number },
      by: number
    ) => by + ballRadius >= paddle.y && by - ballRadius <= paddle.y + paddle.height
    if (ballVx < 0 && x < leftFace && coversY(paddles.left, y)) {
      x = leftFace
    } else if (ballVx > 0 && x > rightFace && coversY(paddles.right, y)) {
      x = rightFace
    }

    return {
      ...live,
      ball: {
        ...live.ball,
        x,
        y,
        vx: ballVx,
        vy,
      },
      paddles,
    }
  }

  return {
    reset,
    onSnapshot,
    sample,
    getHumanY: () => humanY,
    getCountdownEndsAt: () => localCountdownEndsAt,
  }
}

export const MATCH_FRAME_TICK_MS = TICK_MS
export const MATCH_FRAME_HITCH_MS = 80
