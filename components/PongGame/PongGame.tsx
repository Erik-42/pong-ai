'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useSession } from 'next-auth/react'
import '@/lib/game-theme/game-theme.css'
import './PongGame.css'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'
import { useLiveMatch } from '@/components/PongGame/useLiveMatch-PongGame'
import MatchStatus from '@/components/MatchStatus/MatchStatus'
import MatchPlayers from '@/components/MatchPlayers/MatchPlayers'
import CrtFrame from '@/components/CrtFrame/CrtFrame'
import { useFitCanvas } from '@/components/PongGame/useFitCanvas-PongGame'
import { drawSquareScore } from '@/components/PongGame/drawSquareScore-PongGame'
import { usePlayingShell } from '@/components/PongGame/usePlayingShell-PongGame'
import FullscreenToggle from '@/components/FullscreenToggle/FullscreenToggle'
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog'
import {
  applyKeyEvent,
  applyTouchDirection,
  readInputForSide,
  resolveHumanSide,
} from '@/components/PongGame/matchInput-PongGame'
import TouchControls from '@/components/TouchControls/TouchControls'
import type { TouchControlsDirection } from '@/components/TouchControls/TouchControls'
import {
  createMatchFrameSmoother,
  MATCH_FRAME_HITCH_MS,
  MATCH_FRAME_TICK_MS,
} from '@/components/PongGame/createMatchFrameSmoother-PongGame'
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
} from '@/components/PongGame/game-fx-PongGame'
import {
  drawCenterDivider,
  drawCrtPaddle,
  drawGoalFlash,
  drawSquareBall,
  resetBallTrail,
  type GoalFlash,
} from '@/components/PongGame/drawCourt-PongGame'
import { blitCrtBarrel } from '@/components/PongGame/blitCrtBarrel-PongGame'
import {
  COURT_LINE_GAP,
  COURT_PAD_X,
  COURT_SCORE_TOP,
} from '@/lib/court-layout'
import {
  GAME_THEME_ORIGINAL_CLASS,
  readGameThemeTokens,
  type GameThemeTokens,
} from '@/lib/game-theme/game-theme'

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
  username?: string,
  userId?: string,
  fallbackName?: string | null
) {
  if (kind === 'human') {
    if (username) {
      return username
    }
    if (fallbackName) {
      return fallbackName
    }
    if (!userId) {
      return 'En attente'
    }
    return 'Joueur'
  }
  return AI_LABELS[aiType ?? ''] ?? 'IA'
}

function drawServerFrame(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  live: MatchRuntimeState,
  paused: boolean,
  particles: Particle[],
  countdownEndsAt: number | null,
  goalFlash: GoalFlash | null,
  buffer: HTMLCanvasElement,
  bufferCtx: CanvasRenderingContext2D,
  theme: GameThemeTokens
) {
  const w = canvas.width
  const h = canvas.height

  bufferCtx.fillStyle = theme.phosphorBg
  bufferCtx.fillRect(0, 0, w, h)

  drawCenterDivider(bufferCtx, w, h, theme, COURT_LINE_GAP)

  const leftX = COURT_PAD_X
  const rightX = live.width - COURT_PAD_X - live.paddles.right.width

  drawCrtPaddle(
    bufferCtx,
    leftX,
    live.paddles.left.y,
    live.paddles.left.width,
    live.paddles.left.height,
    'left',
    h,
    theme,
    12
  )
  drawCrtPaddle(
    bufferCtx,
    rightX,
    live.paddles.right.y,
    live.paddles.right.width,
    live.paddles.right.height,
    'right',
    h,
    theme,
    12
  )

  drawSquareBall(bufferCtx, live.ball.x, live.ball.y, live.ball.radius, theme)

  if (!paused) {
    stepParticles(particles)
  }
  drawParticles(bufferCtx, particles)

  drawGoalFlash(bufferCtx, w, h, goalFlash, Date.now(), theme)

  drawSquareScore(
    bufferCtx,
    live.score.left,
    w * 0.28,
    COURT_SCORE_TOP,
    theme,
    10,
    0,
    true
  )
  drawSquareScore(
    bufferCtx,
    live.score.right,
    w * 0.72,
    COURT_SCORE_TOP,
    theme,
    10,
    0,
    true
  )

  if (live.status === 'waiting') {
    bufferCtx.fillStyle = theme.overlayWaiting
    bufferCtx.fillRect(0, 0, w, h)
  }

  const now = Date.now()
  if (
    countdownEndsAt !== null &&
    live.status === 'playing' &&
    now < countdownEndsAt
  ) {
    const sec = Math.max(1, Math.ceil((countdownEndsAt - now) / 1000))
    bufferCtx.fillStyle = theme.overlayCountdown
    bufferCtx.fillRect(0, 0, w, h)
    bufferCtx.fillStyle = theme.countdownColor
    bufferCtx.font = '96px monospace'
    bufferCtx.textAlign = 'center'
    bufferCtx.fillText(String(sec), w / 2, h / 2)
    bufferCtx.fillStyle = theme.phosphorInk
    bufferCtx.font = '22px monospace'
    bufferCtx.fillText('Prépare-toi…', w / 2, h / 2 + 56)
  }

  if (paused) {
    bufferCtx.fillStyle = theme.overlayPause
    bufferCtx.fillRect(0, 0, w, h)
    bufferCtx.fillStyle = theme.phosphorInk
    bufferCtx.font = '36px monospace'
    bufferCtx.textAlign = 'center'
    bufferCtx.fillText('PAUSE', w / 2, h / 2)
  }

  blitCrtBarrel(ctx, buffer, w, h, theme.barrelStrength, theme.phosphorBg)
}


export default function PongGame({
  gameId,
  userId,
  apiMode,
  onGameEnd,
  onMatchFinished,
  onRestartDemo,
}: PongGameProps) {
  const { data: session } = useSession()
  const sessionName = session?.user?.name?.trim() || null
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const boardRef = useRef<HTMLDivElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const playersRef = useRef<HTMLDivElement>(null)
  const [isPaused, setIsPaused] = useState(false)
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [demoRestarting, setDemoRestarting] = useState(false)
  const [shareCopied, setShareCopied] = useState(false)
  const isPausedRef = useRef(false)
  const pausedFrameRef = useRef<MatchRuntimeState | null>(null)
  const smootherRef = useRef(createMatchFrameSmoother())
  isPausedRef.current = isPaused

  const keysRef = useRef({ w: false, s: false, up: false, down: false })
  const finishSentRef = useRef(false)
  const hadMatchRef = useRef(false)
  const particlesRef = useRef<Particle[]>([])
  const goalFlashRef = useRef<GoalFlash | null>(null)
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

  useFitCanvas(rootRef, boardRef, canvasRef, playersRef, humanSide)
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

    const buffer = document.createElement('canvas')
    buffer.width = 800
    buffer.height = 600
    const bufferCtx = buffer.getContext('2d')
    if (!bufferCtx) {
      return
    }

    const smoother = smootherRef.current
    let raf = 0
    let lastTs = 0
    const loop = (ts: number) => {
      let dtMs = lastTs === 0 ? MATCH_FRAME_TICK_MS : ts - lastTs
      if (dtMs > MATCH_FRAME_HITCH_MS) {
        dtMs = MATCH_FRAME_TICK_MS
      }
      lastTs = ts
      const snap = liveRef.current
      if (snap) {
        smoother.onSnapshot(snap)
        const sideNow =
          resolveHumanSide(snap, userIdRef.current) ?? humanSideRef.current
        const humans =
          (snap.left.kind === 'human' ? 1 : 0) +
          (snap.right.kind === 'human' ? 1 : 0)
        const soloNow = humans === 1

        let frame: MatchRuntimeState | null
        if (isPausedRef.current) {
          if (!pausedFrameRef.current) {
            pausedFrameRef.current = smoother.sample({
              now: Date.now(),
              dtMs: 0,
              humanSide: sideNow,
              soloHuman: soloNow,
              keys: keysRef.current,
            })
          }
          frame = pausedFrameRef.current
        } else {
          pausedFrameRef.current = null
          frame = smoother.sample({
            now: Date.now(),
            dtMs,
            humanSide: sideNow,
            soloHuman: soloNow,
            keys: keysRef.current,
          })
        }

        if (frame && !isPausedRef.current && frame.status === 'playing') {
          const prevVx = lastBallVxRef.current
          const vx = frame.ball.vx
          if (
            prevVx !== null &&
            prevVx !== 0 &&
            vx !== 0 &&
            Math.sign(prevVx) !== Math.sign(vx)
          ) {
            const nearLeft = frame.ball.x < frame.width * 0.4
            const nearRight = frame.ball.x > frame.width * 0.6
            if (
              (prevVx < 0 && vx > 0 && nearLeft) ||
              (prevVx > 0 && vx < 0 && nearRight)
            ) {
              playPaddleHit()
            }
          }
          lastBallVxRef.current = vx
        }

        if (frame) {
          const theme = readGameThemeTokens(boardRef.current)
          drawServerFrame(
            ctx,
            canvas,
            frame,
            isPausedRef.current,
            particlesRef.current,
            smoother.getCountdownEndsAt(),
            goalFlashRef.current,
            buffer,
            bufferCtx,
            theme
          )
        }
      } else {
        const theme = readGameThemeTokens(boardRef.current)
        ctx.fillStyle = theme.loadingBg
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.fillStyle = theme.loadingInk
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
      const scoredRight = match.score.right > prev.right
      // Point blanc au milieu de la zone du camp qui encaisse.
      if (scoredLeft) {
        goalFlashRef.current = {
          side: 'right',
          until: Date.now() + 700,
        }
      } else if (scoredRight) {
        goalFlashRef.current = {
          side: 'left',
          until: Date.now() + 700,
        }
      }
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
    let inFlight = false
    let pending = false
    let stopped = false
    /** ~30 Hz max — assez pour le paddle, évite la saturation navigateur. */
    const SYNC_MS = 33
    let intervalId = 0

    const stop = () => {
      stopped = true
      pending = false
      if (intervalId) {
        window.clearInterval(intervalId)
        intervalId = 0
      }
    }

    const flush = () => {
      if (stopped || isPausedRef.current) {
        return
      }
      if (liveRef.current?.status === 'finished') {
        stop()
        return
      }
      const { up, down } = readInputForSide(
        humanSide,
        keysRef.current,
        soloHuman
      )
      const paddleY = smootherRef.current.getHumanY()
      const yChanged =
        paddleY !== null &&
        (last.paddleY === null || Math.abs(paddleY - last.paddleY) >= 0.5)
      const changed = up !== last.up || down !== last.down || yChanged
      if (!changed) {
        pending = false
        return
      }
      if (inFlight) {
        pending = true
        return
      }
      const now = Date.now()
      if (now - lastSentAt < SYNC_MS) {
        pending = true
        return
      }

      last = { up, down, paddleY }
      lastSentAt = now
      pending = false
      inFlight = true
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
        .then((res) => {
          // Match disparu / accès refusé : arrêter la sync (évite une boucle 404).
          if (
            res.status === 404 ||
            res.status === 401 ||
            res.status === 403
          ) {
            stop()
          }
        })
        .catch(() => {
          /* sync best-effort — ne pas injecter la réponse dans liveRef
             (updatedAt sans mouvement de balle = saccades). */
        })
        .finally(() => {
          inFlight = false
          if (!stopped && pending) {
            pending = false
            window.setTimeout(flush, 0)
          }
        })
    }

    const onKey = () => {
      if (stopped) {
        return
      }
      pending = true
      // Laisser l’autre handler mettre à jour keysRef avant lecture.
      window.requestAnimationFrame(() => {
        flush()
      })
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    intervalId = window.setInterval(flush, SYNC_MS)
    return () => {
      stop()
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
    }
  }, [gameId, humanSide, soloHuman, liveRef])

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
      leftLabel: sideLabel(
        match.left.kind,
        match.left.aiType,
        match.left.username,
        match.left.userId,
        userId && match.left.userId === userId ? sessionName : null
      ),
      rightLabel: sideLabel(
        match.right.kind,
        match.right.aiType,
        match.right.username,
        match.right.userId,
        userId && match.right.userId === userId ? sessionName : null
      ),
    })
  }, [gameId, match, onMatchFinished, apiMode, userId, sessionName])

  useEffect(() => {
    finishSentRef.current = false
    hadMatchRef.current = false
    endSoundPlayedRef.current = false
    scorePrimedRef.current = false
    lastScoreRef.current = { left: 0, right: 0 }
    lastBallYRef.current = null
    lastBallVxRef.current = null
    particlesRef.current = []
    goalFlashRef.current = null
    pausedFrameRef.current = null
    resetBallTrail()
    smootherRef.current.reset()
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

  const requestLeave = () => {
    const status = match?.status ?? liveRef.current?.status
    if (!status || status === 'finished') {
      onGameEnd()
      return
    }
    setLeaveOpen(true)
    setIsPaused(true)
  }

  const cancelLeave = () => {
    setLeaveOpen(false)
    setIsPaused(false)
  }

  const confirmLeave = () => {
    setLeaveOpen(false)
    onGameEnd()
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
  const sessionFallback = (sideUserId?: string) =>
    userId && sideUserId && sideUserId === userId ? sessionName : null
  const leftPlayerLabel = rosterSource
    ? sideLabel(
        rosterSource.left.kind,
        rosterSource.left.aiType,
        rosterSource.left.username,
        rosterSource.left.userId,
        sessionFallback(rosterSource.left.userId)
      )
    : '…'
  const rightPlayerLabel = rosterSource
    ? sideLabel(
        rosterSource.right.kind,
        rosterSource.right.aiType,
        rosterSource.right.username,
        rosterSource.right.userId,
        sessionFallback(rosterSource.right.userId)
      )
    : '…'

  return (
    <div ref={rootRef} className="pong-game">
      <div className="pong-game__header">
        <div className="pong-game__header-actions">
          <button type="button" className="pong-game__back-button" onClick={requestLeave}>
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
          onBack={requestLeave}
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
        <div ref={playersRef} className="pong-game__players">
          <MatchPlayers
            leftLabel={leftPlayerLabel}
            rightLabel={rightPlayerLabel}
          />
        </div>
        <div
          ref={boardRef}
          className={`pong-game__board ${GAME_THEME_ORIGINAL_CLASS}`}
        >
          <CrtFrame className="pong-game__crt">
            <canvas
              ref={canvasRef}
              className="pong-game__canvas"
              width={800}
              height={600}
            />
          </CrtFrame>
        </div>
        {humanSide ? (
          <div className="pong-game__touch">
            <TouchControls
              disabled={isPaused || match?.status === 'finished'}
              onDirectionChange={(
                direction: TouchControlsDirection,
                pressed: boolean
              ) => {
                applyTouchDirection(
                  keysRef.current,
                  direction,
                  pressed,
                  humanSide,
                  soloHuman
                )
              }}
            />
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        open={leaveOpen}
        title="Quitter la partie"
        message="Voulez-vous vraiment quitter la partie en cours ?"
        cancelLabel="Annuler"
        confirmLabel="OK"
        onCancel={cancelLeave}
        onConfirm={confirmLeave}
      />
    </div>
  )
}
