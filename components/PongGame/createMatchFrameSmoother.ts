import type { MatchRuntimeState } from '@/lib/server/game-engine/types'
import { MATCH_COUNTDOWN_MS } from '@/lib/game-pace'
import { readInputForSide, type MatchKeys } from '@/components/PongGame/matchInput'

const TICK_MS = 1000 / 60
const MAX_FRAME_DT_MS = 32
/** Extrapolation max entre deux snapshots (~120 ms). */
const MAX_EXTRAPOLATE_FRAMES = 7

export type MatchFrameSampleOpts = {
  now: number
  dtMs: number
  humanSide: 'left' | 'right' | null
  soloHuman: boolean
  keys: MatchKeys
}

export type MatchFrameSmoother = {
  reset: () => void
  onSnapshot: (live: MatchRuntimeState, receivedAt?: number) => void
  sample: (opts: MatchFrameSampleOpts) => MatchRuntimeState | null
  getHumanY: () => number | null
  getCountdownEndsAt: () => number | null
}

type BallSnap = {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  /** Horloge client au moment de la réception (pas updatedAt serveur). */
  at: number
}

function ballSig(b: { x: number; y: number; vx: number; vy: number }) {
  return `${b.x.toFixed(1)}|${b.y.toFixed(1)}|${b.vx}|${b.vy}`
}

function clampPaddleY(y: number, height: number, paddleH: number) {
  return Math.max(0, Math.min(height - paddleH, y))
}

/**
 * Affichage fidèle au serveur :
 * - balle = extrapolation depuis le dernier snapshot (aucun rebond local inventé)
 * - raquette humaine = 100 % locale
 * - raquettes distantes = suivi doux
 *
 * Les rebonds / points viennent uniquement du serveur → plus de « j’ai touché
 * puis le point part à l’adversaire ».
 */
export function createMatchFrameSmoother(): MatchFrameSmoother {
  let latest: MatchRuntimeState | null = null
  let snap: BallSnap | null = null
  let lastSig = ''
  let humanY: number | null = null
  let humanSideBound: 'left' | 'right' | null = null
  let remoteLeftY: number | null = null
  let remoteRightY: number | null = null
  let lastScoreLeft = 0
  let lastScoreRight = 0
  let localCountdownEndsAt: number | null = null
  let countdownEpoch: number | null = null
  let gameId = ''

  const reset = () => {
    latest = null
    snap = null
    lastSig = ''
    humanY = null
    humanSideBound = null
    remoteLeftY = null
    remoteRightY = null
    lastScoreLeft = 0
    lastScoreRight = 0
    localCountdownEndsAt = null
    countdownEpoch = null
    gameId = ''
  }

  const adoptBall = (live: MatchRuntimeState, at: number) => {
    snap = {
      x: live.ball.x,
      y: live.ball.y,
      vx: live.ball.vx,
      vy: live.ball.vy,
      radius: live.ball.radius,
      at,
    }
    lastSig = ballSig(live.ball)
  }

  const onSnapshot = (live: MatchRuntimeState, receivedAt = Date.now()) => {
    if (live.id !== gameId) {
      reset()
      gameId = live.id
      latest = live
      lastScoreLeft = live.score.left
      lastScoreRight = live.score.right
      remoteLeftY = live.paddles.left.y
      remoteRightY = live.paddles.right.y
      adoptBall(live, receivedAt)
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

    const scoreChanged =
      live.score.left !== lastScoreLeft || live.score.right !== lastScoreRight
    if (scoreChanged) {
      lastScoreLeft = live.score.left
      lastScoreRight = live.score.right
      adoptBall(live, receivedAt)
      return
    }

    const sig = ballSig(live.ball)
    if (sig !== lastSig) {
      adoptBall(live, receivedAt)
    }
  }

  const sample = (opts: MatchFrameSampleOpts): MatchRuntimeState | null => {
    if (!latest) {
      return null
    }
    const live = latest
    const dtMs = Math.min(Math.max(opts.dtMs, 0), MAX_FRAME_DT_MS)
    const step = dtMs / TICK_MS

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
          let y = humanY
          const move = paddles[side].speed * step
          if (up && !down) {
            y -= move
          } else if (down && !up) {
            y += move
          }
          humanY = clampPaddleY(y, live.height, paddles[side].height)
        }
        paddles[side].y = humanY
        return
      }

      const target = live.paddles[side].y
      if (side === 'left') {
        remoteLeftY =
          remoteLeftY === null ? target : remoteLeftY + (target - remoteLeftY) * 0.4
        paddles[side].y = remoteLeftY
      } else {
        remoteRightY =
          remoteRightY === null
            ? target
            : remoteRightY + (target - remoteRightY) * 0.4
        paddles[side].y = remoteRightY
      }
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

    if (!snap) {
      adoptBall(live, opts.now)
    }

    const s = snap!
    const frames = Math.min(
      Math.max(0, opts.now - s.at) / TICK_MS,
      MAX_EXTRAPOLATE_FRAMES
    )
    let x = s.x + s.vx * frames
    let y = s.y + s.vy * frames
    let vy = s.vy

    if (y < s.radius) {
      y = s.radius
      vy = Math.abs(vy)
    } else if (y > live.height - s.radius) {
      y = live.height - s.radius
      vy = -Math.abs(vy)
    }

    return {
      ...live,
      ball: {
        ...live.ball,
        x,
        y,
        vx: s.vx,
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
