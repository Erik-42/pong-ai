'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import './PongGame.css'
import { AIController } from '@/lib/ai-controller'
import { PONG_PACE } from '@/lib/game-pace'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'
import { useLiveMatch } from '@/components/PongGame/useLiveMatch'
import type { PongApiMode } from '@/types/pong-ui'

interface PongGameProps {
  gameId: string | null
  userId?: string | null
  apiMode: PongApiMode
  mode: 'player-vs-player' | 'player-vs-ai' | 'ai-vs-ai'
  player1AI?: string
  player2AI?: string
  onGameEnd: () => void
  onMatchFinished?: (result: { player1: number; player2: number }) => void
  /** Mode démo auto uniquement : relance une nouvelle partie API. */
  onRestartDemo?: () => void | Promise<void>
}

function resolveHumanSide(
  live: MatchRuntimeState | null,
  uid?: string | null
): 'left' | 'right' | null {
  if (!live || !uid) {
    return null
  }
  if (live.left.kind === 'human' && live.left.userId === uid) {
    return 'left'
  }
  if (live.right.kind === 'human' && live.right.userId === uid) {
    return 'right'
  }
  return null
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
    ctx.fillStyle = 'rgba(0,0,0,0.65)'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fff'
    ctx.font = '22px monospace'
    ctx.fillText('En attente du second joueur…', w / 2, h / 2 - 16)
    ctx.font = '14px monospace'
    ctx.fillText(`ID partie : ${live.id}`, w / 2, h / 2 + 16)
  }

  if (paused) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fff'
    ctx.font = '36px monospace'
    ctx.fillText('PAUSE', w / 2, h / 2)
  }

  if (live.status === 'finished') {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fff'
    ctx.font = '28px monospace'
    const msg =
      live.winner === 'left'
        ? 'Partie terminée — gauche gagne'
        : live.winner === 'right'
          ? 'Partie terminée — droite gagne'
          : 'Partie terminée'
    ctx.fillText(msg, w / 2, h / 2)
  }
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

  const { match, transport, loadError } = useLiveMatch(gameId)
  const latestMatch = useRef<MatchRuntimeState | null>(null)
  latestMatch.current = match

  const humanSide = useMemo(
    () => resolveHumanSide(match, userId),
    [match, userId]
  )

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
    let last = { up: false, down: false }
    const id = window.setInterval(() => {
      const side = humanSide
      const up = side === 'left' ? keysRef.current.w : keysRef.current.up
      const down = side === 'left' ? keysRef.current.s : keysRef.current.down
      if (up === last.up && down === last.down) {
        return
      }
      last = { up, down }
      void fetch(`/api/games/${gameId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'input', side, up, down }),
      })
    }, 45)
    return () => window.clearInterval(id)
  }, [authoritative, gameId, humanSide])

  useEffect(() => {
    if (!authoritative || !gameId || !match || match.status !== 'finished') {
      return
    }
    if (finishSentRef.current) {
      return
    }
    finishSentRef.current = true
    onMatchFinished?.({
      player1: match.score.left,
      player2: match.score.right,
    })
  }, [authoritative, gameId, match, onMatchFinished])

  useEffect(() => {
    finishSentRef.current = false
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
          onMatchFinished?.({ player1: scoreRef.player1, player2: scoreRef.player2 })
        }
        resetBall(-1)
      }
      if (gameState.ball.x > canvas.width) {
        scoreRef.player1 += 1
        if (!hasFinishedRef.current && scoreRef.player1 >= 7) {
          hasFinishedRef.current = true
          onMatchFinished?.({ player1: scoreRef.player1, player2: scoreRef.player2 })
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
      if (player1AI === 'player') {
        if (keysRef.current.w && gameState.paddle1.y > 0) {
          gameState.paddle1.dy = -step
        } else if (
          keysRef.current.s &&
          gameState.paddle1.y < canvas.height - gameState.paddle1.height
        ) {
          gameState.paddle1.dy = step
        } else {
          gameState.paddle1.dy = 0
        }
      }
      if (player2AI === 'player') {
        if (keysRef.current.up && gameState.paddle2.y > 0) {
          gameState.paddle2.dy = -step
        } else if (
          keysRef.current.down &&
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
      switch (e.key.toLowerCase()) {
        case 'w':
          keysRef.current.w = true
          break
        case 's':
          keysRef.current.s = true
          break
        case 'arrowup':
          keysRef.current.up = true
          break
        case 'arrowdown':
          keysRef.current.down = true
          break
        case ' ':
          e.preventDefault()
          setIsPaused((p) => !p)
          break
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.key.toLowerCase()) {
        case 'w':
          keysRef.current.w = false
          break
        case 's':
          keysRef.current.s = false
          break
        case 'arrowup':
          keysRef.current.up = false
          break
        case 'arrowdown':
          keysRef.current.down = false
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [authoritative, mode, player1AI, player2AI, onMatchFinished])

  useEffect(() => {
    if (!authoritative) {
      return
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key.toLowerCase()) {
        case 'w':
          keysRef.current.w = true
          break
        case 's':
          keysRef.current.s = true
          break
        case 'arrowup':
          keysRef.current.up = true
          break
        case 'arrowdown':
          keysRef.current.down = true
          break
        case ' ':
          e.preventDefault()
          setIsPaused((p) => !p)
          break
      }
    }
    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.key.toLowerCase()) {
        case 'w':
          keysRef.current.w = false
          break
        case 's':
          keysRef.current.s = false
          break
        case 'arrowup':
          keysRef.current.up = false
          break
        case 'arrowdown':
          keysRef.current.down = false
          break
      }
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

  return (
    <div className="pong-game">
      <div className="pong-game__header">
        <div className="pong-game__header-actions">
          <button type="button" className="pong-game__back-button" onClick={onGameEnd}>
            Retour au menu
          </button>
          {isWaitingForOpponent ? (
            <button
              type="button"
              className="pong-game__replay-button"
              onClick={() => void handleCopyShareLink()}
            >
              {shareCopied ? 'Lien copié' : 'Copier le lien d’invitation'}
            </button>
          ) : null}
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
            Contrôles : W/S (gauche), ↑/↓ (droite), Espace = pause (affichage seulement en
            ligne serveur).
          </p>
          {isWaitingForOpponent ? (
            <p className="pong-game__hint">
              En attente du 2ᵉ joueur — partage le lien d’invitation ou l’ID de partie.
            </p>
          ) : null}
          {loadError ? <p className="pong-game__error">{loadError}</p> : null}
          {authoritative && humanSide ? (
            <p className="pong-game__hint">Tu joues côté : {humanSide === 'left' ? 'gauche' : 'droite'}</p>
          ) : null}
        </div>
      </div>
      <canvas ref={canvasRef} className="pong-game__canvas" width={800} height={600} />
    </div>
  )
}
