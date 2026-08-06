'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import './PongGame.css'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'
import { MATCH_COUNTDOWN_MS } from '@/lib/game-pace'
import { useLiveMatch } from '@/components/PongGame/useLiveMatch'
import MatchStatus from '@/components/MatchStatus/MatchStatus'
import MatchPlayers from '@/components/MatchPlayers/MatchPlayers'
import { useFitCanvas } from '@/components/PongGame/useFitCanvas'
import { usePlayingShell } from '@/components/PongGame/usePlayingShell'
import FullscreenToggle from '@/components/FullscreenToggle/FullscreenToggle'
import type { MatchFinishedPayload, PongApiMode } from '@/types/pong-ui'
import {
  isSfxEnabled,
  playMatchEnd,
  playPaddleHit,
  playScore,
  playWallHit,
  setSfxEnabled,
} from '@/lib/client/sound-fx'
import {
  drawParticles,
  spawnBurst,
  stepParticles,
  type Particle,
} from '@/components/PongGame/game-fx'

interface PongGameProps {
  /** Toujours fourni : la physique locale sans gameId a été retirée. */
  gameId: string
  userId?: string | null
  apiMode: PongApiMode
  mode: 'player-vs-player' | 'player-vs-ai' | 'ai-vs-ai'
  player1AI?: string
  player2AI?: string
  onGameEnd: () => void
  onMatchFinished?: (result: MatchFinishedPayload) => void
  /** Mode démo auto uniquement : relance une nouvelle partie API. */
  onRestartDemo?: () => void | Promise<void>
}

const AI_LABELS: Record<string, string> = {
  random: 'IA Aléatoire',
  chaser: 'IA Poursuivante',
  predictive: 'IA Prédictive',
  perfect: 'IA Parfaite',
  player: 'Joueur',
}

function sideLabel(
  kind: 'human' | 'ai',
  aiType?: string,
  username?: string
) {
  if (kind === 'human') {
    return username || 'Joueur'
  }
  return AI_LABELS[aiType ?? ''] ?? 'IA'
}

function resolveHumanSide(
  live: MatchRuntimeState | null,
  uid?: string | null
): 'left' | 'right' | null {
  if (!live) {
    return null
  }

  if (uid) {
    if (live.left.kind === 'human' && live.left.userId === uid) {
      return 'left'
    }
    if (live.right.kind === 'human' && live.right.userId === uid) {
      return 'right'
    }
  }

  // Filet : un seul humain dans le match (session id absente / hydration).
  const leftHuman = live.left.kind === 'human'
  const rightHuman = live.right.kind === 'human'
  if (leftHuman && !rightHuman) {
    return 'left'
  }
  if (rightHuman && !leftHuman) {
    return 'right'
  }

  return null
}

/** Solo humain : W/S et flèches contrôlent la même raquette. */
function readInputForSide(
  side: 'left' | 'right',
  keys: { w: boolean; s: boolean; up: boolean; down: boolean },
  soloHuman: boolean
) {
  if (soloHuman) {
    return {
      up: keys.w || keys.up,
      down: keys.s || keys.down,
    }
  }
  if (side === 'left') {
    return { up: keys.w, down: keys.s }
  }
  return { up: keys.up, down: keys.down }
}

function applyKeyEvent(
  keys: { w: boolean; s: boolean; up: boolean; down: boolean },
  e: KeyboardEvent,
  pressed: boolean
) {
  const code = e.code
  const key = e.key.toLowerCase()

  if (code === 'KeyW' || key === 'w' || key === 'z') {
    // Z = position physique W sur AZERTY
    keys.w = pressed
    return true
  }
  if (code === 'KeyS' || key === 's') {
    keys.s = pressed
    return true
  }
  if (code === 'ArrowUp' || key === 'arrowup') {
    keys.up = pressed
    return true
  }
  if (code === 'ArrowDown' || key === 'arrowdown') {
    keys.down = pressed
    return true
  }
  return false
}

function drawServerFrame(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  live: MatchRuntimeState,
  paused: boolean,
  particles: Particle[],
  countdownEndsAt: number | null
) {
  const w = canvas.width
  const h = canvas.height

  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, h)

  ctx.strokeStyle = '#fff'
  ctx.setLineDash([5, 5])
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(w / 2, 0)
  ctx.lineTo(w / 2, h)
  ctx.stroke()
  ctx.setLineDash([])

  const leftX = 12
  const rightX = live.width - 12 - live.paddles.right.width

  ctx.fillStyle = '#fff'
  ctx.fillRect(
    leftX,
    live.paddles.left.y,
    live.paddles.left.width,
    live.paddles.left.height
  )
  ctx.fillRect(
    rightX,
    live.paddles.right.y,
    live.paddles.right.width,
    live.paddles.right.height
  )

  ctx.beginPath()
  ctx.arc(live.ball.x, live.ball.y, live.ball.radius, 0, Math.PI * 2)
  ctx.fill()

  if (paused) {
    stepParticles(particles)
  }
  drawParticles(ctx, particles)

  ctx.font = '48px monospace'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#fff'
  ctx.fillText(
    `${live.score.left}     ${live.score.right}`,
    w / 2,
    50
  )

  if (live.status === 'waiting') {
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    ctx.fillRect(0, 0, w, h)
  }

  const now = Date.now()
  if (
    countdownEndsAt !== null &&
    live.status === 'playing' &&
    now < countdownEndsAt
  ) {
    const sec = Math.max(1, Math.ceil((countdownEndsAt - now) / 1000))
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#a2d149'
    ctx.font = '96px monospace'
    ctx.fillText(String(sec), w / 2, h / 2)
    ctx.fillStyle = '#fff'
    ctx.font = '22px monospace'
    ctx.fillText('Prépare-toi…', w / 2, h / 2 + 56)
  }

  if (paused) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fff'
    ctx.font = '36px monospace'
    ctx.fillText('PAUSE', w / 2, h / 2)
  }
}

const TICK_MS = 1000 / 60
/** Au-delà : hitch GC / onglet — on ignore le gros saut de dt. */
const HITCH_MS = 100
const MAX_FRAME_DT_MS = 32

type PaddleSnapshot = {
  updatedAt: number
  leftY: number
  rightY: number
}

type SmoothingState = {
  gameId: string
  snapUpdatedAt: number
  snapLeftY: number
  snapRightY: number
  prev: PaddleSnapshot | null
  /** Position affichée de la raquette locale — 100 % locale (pas de resync = pas de saccades). */
  humanY: number | null
  humanSide: 'left' | 'right' | null
  /** Fin locale du 3-2-1 (dérivée du remaining serveur, anti clock-skew). */
  localCountdownEndsAt: number | null
  countdownEpoch: number | null
}

function clampPaddleY(y: number, paddle: { height: number }, height: number) {
  return Math.max(0, Math.min(height - paddle.height, y))
}

/** Rebond local d’affichage — AABB élargi (coins + marge). */
function applyDisplayPaddleBounce(
  ball: { x: number; y: number; vx: number; vy: number; radius: number },
  paddles: MatchRuntimeState['paddles'],
  width: number
) {
  const yMargin = 16
  ;(['left', 'right'] as const).forEach((side) => {
    const paddle = paddles[side]
    const paddleLeft = side === 'left' ? 12 : width - 12 - paddle.width
    const paddleRight = paddleLeft + paddle.width
    const r = ball.radius
    const padTop = paddle.y - yMargin
    const padBottom = paddle.y + paddle.height + yMargin

    const hit =
      ball.x + r >= paddleLeft &&
      ball.x - r <= paddleRight &&
      ball.y + r >= padTop &&
      ball.y - r <= padBottom

    if (!hit) {
      return
    }

    if (side === 'left' && ball.vx < 0) {
      ball.vx = Math.abs(ball.vx)
      ball.x = paddleRight + r + 0.5
    } else if (side === 'right' && ball.vx > 0) {
      ball.vx = -Math.abs(ball.vx)
      ball.x = paddleLeft - r - 0.5
    }
  })
}

function noteSnapshot(state: SmoothingState, live: MatchRuntimeState) {
  if (state.gameId !== live.id) {
    state.gameId = live.id
    state.snapUpdatedAt = live.updatedAt
    state.snapLeftY = live.paddles.left.y
    state.snapRightY = live.paddles.right.y
    state.prev = null
    state.humanY = null
    state.humanSide = null
    state.localCountdownEndsAt = null
    state.countdownEpoch = null
  }

  // 3 s locales pleines à la 1ʳᵉ synchro (ne pas suivre le remaining serveur :
  // sinon la balle peut bouger pendant que l’overlay affiche encore 2/1).
  if (
    live.prepReady &&
    live.startsAt !== undefined &&
    state.countdownEpoch !== live.startsAt
  ) {
    state.countdownEpoch = live.startsAt
    state.localCountdownEndsAt = Date.now() + MATCH_COUNTDOWN_MS
  }

  if (live.updatedAt === state.snapUpdatedAt) {
    return
  }

  if (state.snapUpdatedAt > 0) {
    state.prev = {
      updatedAt: state.snapUpdatedAt,
      leftY: state.snapLeftY,
      rightY: state.snapRightY,
    }
  }

  state.snapUpdatedAt = live.updatedAt
  state.snapLeftY = live.paddles.left.y
  state.snapRightY = live.paddles.right.y
}

function isLocalCountdownActive(state: SmoothingState, now: number) {
  return (
    state.localCountdownEndsAt !== null && now < state.localCountdownEndsAt
  )
}

function remotePaddleY(
  side: 'left' | 'right',
  live: MatchRuntimeState,
  now: number,
  state: SmoothingState
): number {
  const currentY = live.paddles[side].y
  const prev = state.prev
  if (!prev || prev.updatedAt >= live.updatedAt) {
    return currentY
  }

  const duration = live.updatedAt - prev.updatedAt
  if (duration <= 0) {
    return currentY
  }

  const prevY = side === 'left' ? prev.leftY : prev.rightY
  // `now` et updatedAt doivent être en même base (Date.now)
  const elapsedFromPrev = Math.max(0, now - prev.updatedAt)
  if (elapsedFromPrev <= duration) {
    const alpha = Math.min(1, elapsedFromPrev / duration)
    return prevY + (currentY - prevY) * alpha
  }

  const velocity = (currentY - prevY) / duration
  // Extrapolation plus longue : snapshots espacés → IA moins « en retard »
  const ahead = Math.min(Math.max(0, now - live.updatedAt), TICK_MS * 10)
  return clampPaddleY(
    currentY + velocity * ahead,
    live.paddles[side],
    live.height
  )
}

/**
 * Extrapolation balle entre snapshots + prédiction raquette locale / interpolation distante.
 */
function smoothLiveState(
  live: MatchRuntimeState,
  opts: {
    now: number
    dtMs: number
    humanSide: 'left' | 'right' | null
    soloHuman: boolean
    keys: { w: boolean; s: boolean; up: boolean; down: boolean }
  },
  state: SmoothingState
): MatchRuntimeState {
  noteSnapshot(state, live)

  const elapsed = Math.max(0, opts.now - live.updatedAt)
  // Plus d’anticipation entre snapshots pour masquer la latence réseau
  const frames = Math.min(elapsed / TICK_MS, 12)
  const dtMs = Math.min(Math.max(opts.dtMs, 0), MAX_FRAME_DT_MS)

  const paddles = {
    left: { ...live.paddles.left },
    right: { ...live.paddles.right },
  }

  ;(['left', 'right'] as const).forEach((side) => {
    if (opts.humanSide === side) {
      const { up, down } = readInputForSide(
        side,
        opts.keys,
        opts.soloHuman
      )
      const paddle = paddles[side]

      // Init une seule fois ; ensuite affichage 100 % local (sinon latence = saccades).
      if (state.humanY === null || state.humanSide !== side) {
        state.humanY = live.paddles[side].y
        state.humanSide = side
      }

      if (dtMs > 0) {
        const step = paddle.speed * (dtMs / TICK_MS)
        let y = state.humanY
        if (up && !down) {
          y -= step
        } else if (down && !up) {
          y += step
        }
        state.humanY = clampPaddleY(y, paddle, live.height)
      }

      paddle.y = state.humanY
      return
    }

    paddles[side].y = remotePaddleY(side, live, opts.now, state)
  })

  if (
    live.status !== 'playing' ||
    !live.prepReady ||
    isLocalCountdownActive(state, opts.now) ||
    (live.startsAt !== undefined &&
      state.localCountdownEndsAt === null &&
      opts.now < live.startsAt)
  ) {
    return {
      ...live,
      // Force le centre tant que le 3-2-1 local tourne (évite balle serveur anticipée).
      ball: isLocalCountdownActive(state, opts.now)
        ? {
            ...live.ball,
            x: live.width / 2,
            y: live.height / 2,
          }
        : live.ball,
      paddles,
    }
  }

  let ballX = live.ball.x + live.ball.vx * frames
  let ballY = live.ball.y + live.ball.vy * frames
  let vx = live.ball.vx
  let vy = live.ball.vy

  // Rebonds haut/bas approximatifs pour éviter que la balle « sorte » visuellement.
  if (ballY < live.ball.radius) {
    ballY = live.ball.radius
    vy = Math.abs(vy)
  } else if (ballY > live.height - live.ball.radius) {
    ballY = live.height - live.ball.radius
    vy = -Math.abs(vy)
  }

  const displayBall = {
    x: ballX,
    y: ballY,
    vx,
    vy,
    radius: live.ball.radius,
  }
  applyDisplayPaddleBounce(displayBall, paddles, live.width)

  return {
    ...live,
    ball: {
      ...live.ball,
      x: displayBall.x,
      y: displayBall.y,
      vx: displayBall.vx,
      vy: displayBall.vy,
    },
    paddles,
  }
}

export default function PongGame({
  gameId,
  userId,
  apiMode,
  onGameEnd,
  onMatchFinished,
  onRestartDemo,
}: PongGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const boardRef = useRef<HTMLDivElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const [isPaused, setIsPaused] = useState(false)
  const [demoRestarting, setDemoRestarting] = useState(false)
  const [shareCopied, setShareCopied] = useState(false)
  const isPausedRef = useRef(false)
  const pausedFrameRef = useRef<MatchRuntimeState | null>(null)
  const smoothStateRef = useRef<SmoothingState>({
    gameId: '',
    snapUpdatedAt: 0,
    snapLeftY: 0,
    snapRightY: 0,
    prev: null,
    humanY: null,
    humanSide: null,
    localCountdownEndsAt: null,
    countdownEpoch: null,
  })
  isPausedRef.current = isPaused

  const keysRef = useRef({ w: false, s: false, up: false, down: false })
  const finishSentRef = useRef(false)
  const hadMatchRef = useRef(false)
  const particlesRef = useRef<Particle[]>([])
  const lastScoreRef = useRef({ left: 0, right: 0 })
  const scorePrimedRef = useRef(false)
  const lastBallYRef = useRef<number | null>(null)
  const lastBallVxRef = useRef<number | null>(null)
  const endSoundPlayedRef = useRef(false)
  const [sfxOn, setSfxOn] = useState(true)

  const { match, liveRef, transport, loadError } = useLiveMatch(gameId)
  const humanSideRef = useRef<'left' | 'right' | null>(null)
  const soloHumanRef = useRef(false)
  const userIdRef = useRef(userId)
  userIdRef.current = userId

  const humanSide = useMemo(() => {
    return resolveHumanSide(match ?? liveRef.current, userId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match, userId, match?.left.userId, match?.right.userId, match?.status])

  const soloHuman = useMemo(() => {
    const src = match ?? liveRef.current
    if (!src) {
      return false
    }
    const humans =
      (src.left.kind === 'human' ? 1 : 0) + (src.right.kind === 'human' ? 1 : 0)
    return humans === 1
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match])

  humanSideRef.current = humanSide
  soloHumanRef.current = soloHuman

  useFitCanvas(rootRef, boardRef, canvasRef)
  usePlayingShell(true)

  useEffect(() => {
    setSfxOn(isSfxEnabled())
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      return
    }

    canvas.width = 800
    canvas.height = 600

    let raf = 0
    let lastTs = 0
    const loop = (ts: number) => {
      let dtMs = lastTs === 0 ? TICK_MS : ts - lastTs
      // Sous charge / retour d’onglet : éviter un énorme pas qui fige ou téléporte.
      if (dtMs > HITCH_MS) {
        dtMs = TICK_MS
      }
      lastTs = ts
      const snap = liveRef.current
      if (snap) {
        // Toujours dériver le côté depuis le snapshot live (pas seulement le state React)
        const sideNow =
          resolveHumanSide(snap, userIdRef.current) ?? humanSideRef.current
        const humans =
          (snap.left.kind === 'human' ? 1 : 0) +
          (snap.right.kind === 'human' ? 1 : 0)
        const soloNow = humans === 1

        // Son de rebond raquette : inversion de vx près d’une raquette
        if (!isPausedRef.current && snap.status === 'playing') {
          const prevVx = lastBallVxRef.current
          const vx = snap.ball.vx
          if (prevVx !== null && prevVx !== 0 && vx !== 0 && Math.sign(prevVx) !== Math.sign(vx)) {
            const nearLeft = snap.ball.x < snap.width * 0.4
            const nearRight = snap.ball.x > snap.width * 0.6
            if ((prevVx < 0 && vx > 0 && nearLeft) || (prevVx > 0 && vx < 0 && nearRight)) {
              playPaddleHit()
            }
          }
          lastBallVxRef.current = vx
        }
        let frame: MatchRuntimeState
        if (isPausedRef.current) {
          if (!pausedFrameRef.current) {
            pausedFrameRef.current = smoothLiveState(
              snap,
              {
                now: Date.now(),
                dtMs: 0,
                humanSide: sideNow,
                soloHuman: soloNow,
                keys: keysRef.current,
              },
              smoothStateRef.current
            )
          }
          frame = pausedFrameRef.current
        } else {
          pausedFrameRef.current = null
          frame = smoothLiveState(
            snap,
            {
              now: Date.now(),
              dtMs,
              humanSide: sideNow,
              soloHuman: soloNow,
              keys: keysRef.current,
            },
            smoothStateRef.current
          )
        }
        drawServerFrame(
          ctx,
          canvas,
          frame,
          isPausedRef.current,
          particlesRef.current,
          smoothStateRef.current.localCountdownEndsAt
        )
      } else {
        ctx.fillStyle = '#000'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.fillStyle = '#888'
        ctx.font = '18px monospace'
        ctx.textAlign = 'center'
        ctx.fillText('Chargement du match…', canvas.width / 2, canvas.height / 2)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        lastTs = 0
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVisibility)
    }
    // liveRef est une ref stable — volontairement omis des deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId])

  useEffect(() => {
    if (!match) {
      return
    }
    if (!scorePrimedRef.current) {
      lastScoreRef.current = {
        left: match.score.left,
        right: match.score.right,
      }
      scorePrimedRef.current = true
      lastBallYRef.current = match.ball.y
      return
    }
    const prev = lastScoreRef.current
    if (
      !isPausedRef.current &&
      (match.score.left !== prev.left ||
        match.score.right !== prev.right)
    ) {
      const scoredLeft = match.score.left > prev.left
      spawnBurst(
        particlesRef.current,
        scoredLeft ? match.width * 0.75 : match.width * 0.25,
        match.height / 2,
        18
      )
      playScore()
      lastScoreRef.current = {
        left: match.score.left,
        right: match.score.right,
      }
    }

    const by = match.ball.y
    const prevY = lastBallYRef.current
    if (
      !isPausedRef.current &&
      prevY !== null &&
      ((prevY > match.ball.radius + 2 && by <= match.ball.radius + 2) ||
        (prevY < match.height - match.ball.radius - 2 &&
          by >= match.height - match.ball.radius - 2))
    ) {
      playWallHit()
    }
    if (!isPausedRef.current) {
      lastBallYRef.current = by
    }

    if (
      match.status === 'finished' &&
      !endSoundPlayedRef.current &&
      !isPausedRef.current
    ) {
      endSoundPlayedRef.current = true
      playMatchEnd()
      spawnBurst(particlesRef.current, match.width / 2, match.height / 2, 28)
    }
  }, [match])

  useEffect(() => {
    if (!humanSide) {
      return
    }
    let last = { up: false, down: false, paddleY: null as number | null }
    let lastSentAt = 0
    const SYNC_MS = 50

    const flush = () => {
      if (isPausedRef.current) {
        return
      }
      const { up, down } = readInputForSide(
        humanSide,
        keysRef.current,
        soloHuman
      )
      const paddleY = smoothStateRef.current.humanY
      const yChanged =
        paddleY !== null &&
        (last.paddleY === null || Math.abs(paddleY - last.paddleY) >= 0.5)
      const changed = up !== last.up || down !== last.down || yChanged
      const dueSync = Date.now() - lastSentAt >= SYNC_MS
      if (!changed && !dueSync) {
        return
      }
      last = { up, down, paddleY }
      lastSentAt = Date.now()
      void fetch(`/api/games/${gameId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'input',
          side: humanSide,
          up,
          down,
          ...(paddleY !== null ? { paddleY } : {}),
        }),
      })
    }

    const onKey = () => flush()
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    const id = window.setInterval(flush, SYNC_MS)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
      window.clearInterval(id)
    }
  }, [gameId, humanSide, soloHuman])

  useEffect(() => {
    if (!match || match.status !== 'finished') {
      return
    }
    if (finishSentRef.current) {
      return
    }
    finishSentRef.current = true
    onMatchFinished?.({
      gameId,
      mode: apiMode,
      scoreLeft: match.score.left,
      scoreRight: match.score.right,
      winner: match.winner,
      durationMs: Math.max(0, Date.now() - match.startedAt),
      leftLabel: sideLabel(match.left.kind, match.left.aiType, match.left.username),
      rightLabel: sideLabel(
        match.right.kind,
        match.right.aiType,
        match.right.username
      ),
    })
  }, [gameId, match, onMatchFinished, apiMode])

  useEffect(() => {
    finishSentRef.current = false
    hadMatchRef.current = false
    endSoundPlayedRef.current = false
    scorePrimedRef.current = false
    lastScoreRef.current = { left: 0, right: 0 }
    lastBallYRef.current = null
    lastBallVxRef.current = null
    particlesRef.current = []
    pausedFrameRef.current = null
    smoothStateRef.current = {
      gameId: '',
      snapUpdatedAt: 0,
      snapLeftY: 0,
      snapRightY: 0,
      prev: null,
      humanY: null,
      humanSide: null,
      localCountdownEndsAt: null,
      countdownEpoch: null,
    }
    setIsPaused(false)
  }, [gameId])

  const toggleSfx = () => {
    const next = !sfxOn
    setSfxOn(next)
    setSfxEnabled(next)
  }
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (applyKeyEvent(keysRef.current, e, true)) {
        e.preventDefault()
        return
      }
      if (e.key === ' ' || e.code === 'Space') {
        if (e.repeat) {
          return
        }
        e.preventDefault()
        setIsPaused((p) => !p)
      }
    }
    const handleKeyUp = (e: KeyboardEvent) => {
      applyKeyEvent(keysRef.current, e, false)
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])

  const transportLabel =
    transport === 'pusher' ? 'temps réel (Pusher)' : 'sync (~20 fps + smooth)'

  const handleRestartDemoClick = () => {
    if (!onRestartDemo || demoRestarting) {
      return
    }
    setDemoRestarting(true)
    void Promise.resolve(onRestartDemo()).finally(() => setDemoRestarting(false))
  }

  const handleCopyShareLink = async () => {
    if (typeof window === 'undefined') {
      return
    }
    const url = `${window.location.origin}/?gameId=${encodeURIComponent(gameId)}`
    try {
      await navigator.clipboard.writeText(url)
      setShareCopied(true)
      window.setTimeout(() => setShareCopied(false), 2000)
    } catch {
      window.prompt('Copie ce lien pour inviter ton adversaire :', url)
    }
  }

  const isWaitingForOpponent = Boolean(
    match?.status === 'waiting' && apiMode === 'player-vs-player'
  )
  const isLoadingMatch = Boolean(!match && !loadError)
  if (match) {
    hadMatchRef.current = true
  }
  const isDisconnected = Boolean(loadError && hadMatchRef.current && !match)
  const showErrorPanel = Boolean(loadError && !isDisconnected)

  const rosterSource = match ?? liveRef.current
  const leftPlayerLabel = rosterSource
    ? sideLabel(
        rosterSource.left.kind,
        rosterSource.left.aiType,
        rosterSource.left.username
      )
    : '…'
  const rightPlayerLabel = rosterSource
    ? sideLabel(
        rosterSource.right.kind,
        rosterSource.right.aiType,
        rosterSource.right.username
      )
    : '…'

  return (
    <div ref={rootRef} className="pong-game">
      <div className="pong-game__header">
        <div className="pong-game__header-actions">
          <button type="button" className="pong-game__back-button" onClick={onGameEnd}>
            Retour au menu
          </button>
          {onRestartDemo ? (
            <button
              type="button"
              className="pong-game__replay-button"
              onClick={handleRestartDemoClick}
              disabled={demoRestarting}
            >
              {demoRestarting ? 'Relance…' : 'Nouvelle partie'}
            </button>
          ) : null}
          <button
            type="button"
            className="pong-game__sfx-button"
            onClick={toggleSfx}
            aria-pressed={sfxOn}
          >
            {sfxOn ? 'Sons ON' : 'Sons OFF'}
          </button>
          <FullscreenToggle
            targetRef={rootRef}
            className="pong-game__fullscreen-button"
          />
        </div>
        <div className="pong-game__meta">
          <span className="pong-game__badge">{transportLabel}</span>
          <span className="pong-game__badge pong-game__badge--dim">{apiMode}</span>
          <span className="pong-game__badge pong-game__badge--dim">
            id {gameId.slice(0, 8)}…
          </span>
        </div>
        <div className="pong-game__controls">
          <p>
            {soloHuman
              ? 'Contrôles : W/Z/S ou ↑/↓ — Espace = pause (affichage).'
              : humanSide === 'left'
                ? 'Contrôles : W/Z (haut) et S (bas) — Espace = pause (affichage).'
                : humanSide === 'right'
                  ? 'Contrôles : ↑/↓ — Espace = pause (affichage).'
                  : 'Contrôles : W/S (gauche), ↑/↓ (droite), Espace = pause (affichage).'}
          </p>
          {humanSide ? (
            <p className="pong-game__hint">
              Tu joues côté : {humanSide === 'left' ? 'gauche' : 'droite'}
            </p>
          ) : null}
        </div>
      </div>

      {isLoadingMatch ? (
        <MatchStatus
          kind="loading"
          message="Connexion au match en cours…"
          onBack={onGameEnd}
        />
      ) : null}
      {isWaitingForOpponent ? (
        <MatchStatus
          kind="waiting"
          message="En attente du second joueur — partage le lien d’invitation."
          gameId={gameId}
          shareCopied={shareCopied}
          onCopyLink={() => void handleCopyShareLink()}
          onBack={onGameEnd}
        />
      ) : null}
      {showErrorPanel ? (
        <MatchStatus
          kind="error"
          message={loadError}
          onBack={onGameEnd}
          onRetry={() => window.location.reload()}
        />
      ) : null}
      {isDisconnected ? (
        <MatchStatus
          kind="disconnected"
          message={loadError ?? 'Connexion au match perdue.'}
          onBack={onGameEnd}
          onRetry={() => window.location.reload()}
        />
      ) : null}

      <div className="pong-game__stage">
        <MatchPlayers leftLabel={leftPlayerLabel} rightLabel={rightPlayerLabel} />
        <div ref={boardRef} className="pong-game__board">
          <canvas
            ref={canvasRef}
            className="pong-game__canvas"
            width={800}
            height={600}
          />
        </div>
      </div>
    </div>
  )
}
