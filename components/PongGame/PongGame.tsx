'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import './PongGame.css'
import { AIController } from '@/lib/ai-controller'
import { PONG_PACE } from '@/lib/game-pace'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'
import { useLiveMatch } from '@/components/PongGame/useLiveMatch'
import MatchStatus from '@/components/MatchStatus/MatchStatus'
import type { MatchFinishedPayload, PongApiMode } from '@/types/pong-ui'

interface PongGameProps {
  gameId: string | null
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
  paused: boolean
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

  ctx.font = '48px monospace'
  ctx.textAlign = 'center'
  ctx.fillText(
    `${live.score.left}     ${live.score.right}`,
    w / 2,
    50
  )

  if (live.status === 'waiting') {
    // Overlay léger : le panneau MatchStatus porte le message principal.
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    ctx.fillRect(0, 0, w, h)
  }

  if (paused) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fff'
    ctx.font = '36px monospace'
    ctx.fillText('PAUSE', w / 2, h / 2)
  }

  // Fin de partie : pas d’overlay lourd — l’écran MatchResult prend le relais.
}

export default function PongGame({
  gameId,
  userId,
  apiMode,
  mode,
  player1AI = 'player',
  player2AI = 'ai',
  onGameEnd,
  onMatchFinished,
  onRestartDemo,
}: PongGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isPaused, setIsPaused] = useState(false)
  const [demoRestarting, setDemoRestarting] = useState(false)
  const [shareCopied, setShareCopied] = useState(false)
  const isPausedRef = useRef(false)
  isPausedRef.current = isPaused

  const keysRef = useRef({ w: false, s: false, up: false, down: false })
  const finishSentRef = useRef(false)
  const hadMatchRef = useRef(false)

  const { match, transport, loadError } = useLiveMatch(gameId)
  const latestMatch = useRef<MatchRuntimeState | null>(null)
  latestMatch.current = match

  const humanSide = useMemo(
    () => resolveHumanSide(match, userId),
    [match, userId]
  )

  const soloHuman = useMemo(() => {
    if (!match) {
      return false
    }
    const humans =
      (match.left.kind === 'human' ? 1 : 0) + (match.right.kind === 'human' ? 1 : 0)
    return humans === 1
  }, [match])

  const authoritative = Boolean(gameId)

  useEffect(() => {
    if (!authoritative || !gameId) {
      return
    }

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
    const loop = () => {
      const live = latestMatch.current
      if (live) {
        drawServerFrame(ctx, canvas, live, isPausedRef.current)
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

    return () => cancelAnimationFrame(raf)
  }, [authoritative, gameId])

  useEffect(() => {
    if (!authoritative || !gameId || !humanSide) {
      return
    }
    const id = window.setInterval(() => {
      const side = humanSide
      const { up, down } = readInputForSide(side, keysRef.current, soloHuman)
      void fetch(`/api/games/${gameId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'input', side, up, down }),
      })
    }, 45)
    return () => window.clearInterval(id)
  }, [authoritative, gameId, humanSide, soloHuman])

  useEffect(() => {
    if (!authoritative || !gameId || !match || match.status !== 'finished') {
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
  }, [authoritative, gameId, match, onMatchFinished, apiMode])

  useEffect(() => {
    finishSentRef.current = false
    hadMatchRef.current = false
  }, [gameId])

  useEffect(() => {
    if (authoritative) {
      return
    }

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

    const gameState = {
      ball: {
        x: canvas.width / 2,
        y: canvas.height / 2,
        dx: Math.random() > 0.5 ? PONG_PACE.ballInitialVx : -PONG_PACE.ballInitialVx,
        dy: Math.random() > 0.5 ? PONG_PACE.ballInitialVy : -PONG_PACE.ballInitialVy,
        radius: 8,
        speed: PONG_PACE.ballInitialVx,
      },
      paddle1: {
        x: 10,
        y: canvas.height / 2 - 50,
        width: 10,
        height: 100,
        dy: 0,
      },
      paddle2: {
        x: canvas.width - 20,
        y: canvas.height / 2 - 50,
        width: 10,
        height: 100,
        dy: 0,
      },
    }

    const scoreRef = { player1: 0, player2: 0 }
    const aiController = new AIController()
    const hasFinishedRef = { current: false }
    const localStartedAt = Date.now()

    const emitLocalFinish = (winner: 'left' | 'right') => {
      onMatchFinished?.({
        gameId: null,
        mode: apiMode,
        scoreLeft: scoreRef.player1,
        scoreRight: scoreRef.player2,
        winner,
        durationMs: Math.max(0, Date.now() - localStartedAt),
        leftLabel: sideLabel(
          player1AI === 'player' ? 'human' : 'ai',
          player1AI === 'player' ? undefined : player1AI
        ),
        rightLabel: sideLabel(
          player2AI === 'player' ? 'human' : 'ai',
          player2AI === 'player' ? undefined : player2AI
        ),
      })
    }

    const resetBall = (toward: 1 | -1) => {
      gameState.ball.x = canvas.width / 2
      gameState.ball.y = canvas.height / 2
      gameState.ball.dx = toward * PONG_PACE.ballServeVx
      gameState.ball.dy =
        Math.random() > 0.5 ? PONG_PACE.ballServeVy : -PONG_PACE.ballServeVy
    }

    const checkCollision = () => {
      if (
        gameState.ball.y - gameState.ball.radius <= 0 ||
        gameState.ball.y + gameState.ball.radius >= canvas.height
      ) {
        gameState.ball.dy = -gameState.ball.dy
      }
      if (
        gameState.ball.x - gameState.ball.radius <=
          gameState.paddle1.x + gameState.paddle1.width &&
        gameState.ball.x > gameState.paddle1.x &&
        gameState.ball.y >= gameState.paddle1.y &&
        gameState.ball.y <= gameState.paddle1.y + gameState.paddle1.height
      ) {
        gameState.ball.dx = -gameState.ball.dx
      }
      if (
        gameState.ball.x + gameState.ball.radius >= gameState.paddle2.x &&
        gameState.ball.x < gameState.paddle2.x + gameState.paddle2.width &&
        gameState.ball.y >= gameState.paddle2.y &&
        gameState.ball.y <= gameState.paddle2.y + gameState.paddle2.height
      ) {
        gameState.ball.dx = -gameState.ball.dx
      }
      if (gameState.ball.x < 0) {
        scoreRef.player2 += 1
        if (!hasFinishedRef.current && scoreRef.player2 >= 7) {
          hasFinishedRef.current = true
          emitLocalFinish('right')
        }
        resetBall(-1)
      }
      if (gameState.ball.x > canvas.width) {
        scoreRef.player1 += 1
        if (!hasFinishedRef.current && scoreRef.player1 >= 7) {
          hasFinishedRef.current = true
          emitLocalFinish('left')
        }
        resetBall(1)
      }
    }

    const updateAI = () => {
      if (player1AI !== 'player') {
        gameState.paddle1.dy = aiController.getMove(
          player1AI,
          gameState.ball,
          gameState.paddle1,
          canvas.height
        )
      }
      if (player2AI !== 'player') {
        gameState.paddle2.dy = aiController.getMove(
          player2AI,
          gameState.ball,
          gameState.paddle2,
          canvas.height
        )
      }
    }

    const update = () => {
      if (isPausedRef.current) {
        return
      }
      const step = PONG_PACE.paddleSpeed
      const solo =
        (player1AI === 'player' ? 1 : 0) + (player2AI === 'player' ? 1 : 0) === 1
      const leftInput = readInputForSide('left', keysRef.current, solo && player1AI === 'player')
      const rightInput = readInputForSide('right', keysRef.current, solo && player2AI === 'player')

      if (player1AI === 'player') {
        if (leftInput.up && gameState.paddle1.y > 0) {
          gameState.paddle1.dy = -step
        } else if (
          leftInput.down &&
          gameState.paddle1.y < canvas.height - gameState.paddle1.height
        ) {
          gameState.paddle1.dy = step
        } else {
          gameState.paddle1.dy = 0
        }
      }
      if (player2AI === 'player') {
        if (rightInput.up && gameState.paddle2.y > 0) {
          gameState.paddle2.dy = -step
        } else if (
          rightInput.down &&
          gameState.paddle2.y < canvas.height - gameState.paddle2.height
        ) {
          gameState.paddle2.dy = step
        } else {
          gameState.paddle2.dy = 0
        }
      }
      updateAI()
      gameState.paddle1.y += gameState.paddle1.dy
      gameState.paddle2.y += gameState.paddle2.dy
      gameState.paddle1.y = Math.max(
        0,
        Math.min(canvas.height - gameState.paddle1.height, gameState.paddle1.y)
      )
      gameState.paddle2.y = Math.max(
        0,
        Math.min(canvas.height - gameState.paddle2.height, gameState.paddle2.y)
      )
      gameState.ball.x += gameState.ball.dx
      gameState.ball.y += gameState.ball.dy
      checkCollision()
    }

    const draw = () => {
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.strokeStyle = '#fff'
      ctx.setLineDash([5, 5])
      ctx.beginPath()
      ctx.moveTo(canvas.width / 2, 0)
      ctx.lineTo(canvas.width / 2, canvas.height)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = '#fff'
      ctx.fillRect(
        gameState.paddle1.x,
        gameState.paddle1.y,
        gameState.paddle1.width,
        gameState.paddle1.height
      )
      ctx.fillRect(
        gameState.paddle2.x,
        gameState.paddle2.y,
        gameState.paddle2.width,
        gameState.paddle2.height
      )
      ctx.beginPath()
      ctx.arc(
        gameState.ball.x,
        gameState.ball.y,
        gameState.ball.radius,
        0,
        Math.PI * 2
      )
      ctx.fill()
      ctx.font = '48px monospace'
      ctx.textAlign = 'center'
      ctx.fillText(
        `${scoreRef.player1}     ${scoreRef.player2}`,
        canvas.width / 2,
        50
      )
      if (isPausedRef.current) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.fillStyle = '#fff'
        ctx.font = '36px monospace'
        ctx.fillText('PAUSE', canvas.width / 2, canvas.height / 2)
      }
    }

    let raf = 0
    const loop = () => {
      update()
      draw()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    const handleKeyDown = (e: KeyboardEvent) => {
      if (applyKeyEvent(keysRef.current, e, true)) {
        e.preventDefault()
        return
      }
      if (e.key === ' ' || e.code === 'Space') {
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
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [authoritative, mode, player1AI, player2AI, onMatchFinished, apiMode])

  useEffect(() => {
    if (!authoritative) {
      return
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (applyKeyEvent(keysRef.current, e, true)) {
        e.preventDefault()
        return
      }
      if (e.key === ' ' || e.code === 'Space') {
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
  }, [authoritative])

  const transportLabel =
    !authoritative ? 'local' : transport === 'pusher' ? 'temps réel (Pusher)' : 'polling (~8 fps)'

  const handleRestartDemoClick = () => {
    if (!onRestartDemo || demoRestarting) {
      return
    }
    setDemoRestarting(true)
    void Promise.resolve(onRestartDemo()).finally(() => setDemoRestarting(false))
  }

  const handleCopyShareLink = async () => {
    if (!gameId || typeof window === 'undefined') {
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
    authoritative && match?.status === 'waiting' && apiMode === 'player-vs-player'
  )
  const isLoadingMatch = Boolean(authoritative && !match && !loadError)
  if (match) {
    hadMatchRef.current = true
  }
  const isDisconnected = Boolean(
    authoritative && loadError && hadMatchRef.current && !match
  )
  const showErrorPanel = Boolean(authoritative && loadError && !isDisconnected)

  return (
    <div className="pong-game">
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
        </div>
        <div className="pong-game__meta">
          <span className="pong-game__badge">{transportLabel}</span>
          <span className="pong-game__badge pong-game__badge--dim">{apiMode}</span>
          {gameId ? (
            <span className="pong-game__badge pong-game__badge--dim">
              id {gameId.slice(0, 8)}…
            </span>
          ) : null}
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
          {authoritative && humanSide ? (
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

      <canvas ref={canvasRef} className="pong-game__canvas" width={800} height={600} />
    </div>
  )
}
