'use client'

import { useEffect, useRef, useState } from 'react'
import './PongGame.css'
import { AIController } from '@/lib/ai-controller'

interface PongGameProps {
  mode: 'player-vs-player' | 'player-vs-ai' | 'ai-vs-ai'
  player1AI?: string
  player2AI?: string
  onGameEnd: () => void
  onMatchFinished?: (result: { player1: number; player2: number }) => void
}

export default function PongGame({
  mode,
  player1AI = 'player',
  player2AI = 'ai',
  onGameEnd,
  onMatchFinished,
}: PongGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [score, setScore] = useState({ player1: 0, player2: 0 })
  const [isPaused, setIsPaused] = useState(false)
  const scoreRef = useRef({ player1: 0, player2: 0 })
  const gameStateRef = useRef<any>(null)
  const keysRef = useRef({ w: false, s: false, up: false, down: false })
  const aiController = useRef(new AIController())
  const hasFinishedRef = useRef(false)

  useEffect(() => {
    scoreRef.current = { player1: 0, player2: 0 }
    setScore({ player1: 0, player2: 0 })
    hasFinishedRef.current = false

    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = 800
    canvas.height = 600

    const gameState = {
      ball: {
        x: canvas.width / 2,
        y: canvas.height / 2,
        dx: 5,
        dy: 5,
        radius: 10,
        speed: 5,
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

    gameStateRef.current = gameState

    const drawBall = () => {
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.arc(gameState.ball.x, gameState.ball.y, gameState.ball.radius, 0, Math.PI * 2)
      ctx.fill()
    }

    const drawPaddle = (x: number, y: number, width: number, height: number) => {
      ctx.fillStyle = '#fff'
      ctx.fillRect(x, y, width, height)
    }

    const drawNet = () => {
      ctx.strokeStyle = '#fff'
      ctx.setLineDash([5, 5])
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(canvas.width / 2, 0)
      ctx.lineTo(canvas.width / 2, canvas.height)
      ctx.stroke()
      ctx.setLineDash([])
    }

    const checkCollision = () => {
      // Collision avec les parois horizontales
      if (gameState.ball.y - gameState.ball.radius <= 0 || gameState.ball.y + gameState.ball.radius >= canvas.height) {
        gameState.ball.dy = -gameState.ball.dy
      }

      // Collision avec la raquette gauche
      if (
        gameState.ball.x - gameState.ball.radius <= gameState.paddle1.x + gameState.paddle1.width &&
        gameState.ball.x > gameState.paddle1.x &&
        gameState.ball.y >= gameState.paddle1.y &&
        gameState.ball.y <= gameState.paddle1.y + gameState.paddle1.height
      ) {
        gameState.ball.dx = -gameState.ball.dx
        const hitPos = (gameState.ball.y - (gameState.paddle1.y + gameState.paddle1.height / 2)) / (gameState.paddle1.height / 2)
        gameState.ball.dy = hitPos * 5
      }

      // Collision avec la raquette droite
      if (
        gameState.ball.x + gameState.ball.radius >= gameState.paddle2.x &&
        gameState.ball.x < gameState.paddle2.x + gameState.paddle2.width &&
        gameState.ball.y >= gameState.paddle2.y &&
        gameState.ball.y <= gameState.paddle2.y + gameState.paddle2.height
      ) {
        gameState.ball.dx = -gameState.ball.dx
        const hitPos = (gameState.ball.y - (gameState.paddle2.y + gameState.paddle2.height / 2)) / (gameState.paddle2.height / 2)
        gameState.ball.dy = hitPos * 5
      }

      // But
      if (gameState.ball.x < 0) {
        setScore((prev) => {
          const next = { ...prev, player2: prev.player2 + 1 }
          if (!hasFinishedRef.current && next.player2 >= 7) {
            hasFinishedRef.current = true
            onMatchFinished?.(next)
          }
          scoreRef.current = next
          return next
        })
        resetBall()
      }
      if (gameState.ball.x > canvas.width) {
        setScore((prev) => {
          const next = { ...prev, player1: prev.player1 + 1 }
          if (!hasFinishedRef.current && next.player1 >= 7) {
            hasFinishedRef.current = true
            onMatchFinished?.(next)
          }
          scoreRef.current = next
          return next
        })
        resetBall()
      }
    }

    const resetBall = () => {
      gameState.ball.x = canvas.width / 2
      gameState.ball.y = canvas.height / 2
      gameState.ball.dx = (Math.random() > 0.5 ? 1 : -1) * 5
      gameState.ball.dy = (Math.random() > 0.5 ? 1 : -1) * 5
    }

    const updateAI = () => {
      // IA pour le joueur 1
      if (player1AI !== 'player') {
        const aiMove = aiController.current.getMove(
          player1AI,
          gameState.ball,
          gameState.paddle1,
          canvas.height
        )
        gameState.paddle1.dy = aiMove
      }

      // IA pour le joueur 2
      if (player2AI !== 'player') {
        const aiMove = aiController.current.getMove(
          player2AI,
          gameState.ball,
          gameState.paddle2,
          canvas.height
        )
        gameState.paddle2.dy = aiMove
      }
    }

    const update = () => {
      if (isPaused) return

      // Mise à jour des raquettes
      if (player1AI === 'player') {
        if (keysRef.current.w && gameState.paddle1.y > 0) {
          gameState.paddle1.dy = -5
        } else if (keysRef.current.s && gameState.paddle1.y < canvas.height - gameState.paddle1.height) {
          gameState.paddle1.dy = 5
        } else {
          gameState.paddle1.dy = 0
        }
      }

      if (player2AI === 'player') {
        if (keysRef.current.up && gameState.paddle2.y > 0) {
          gameState.paddle2.dy = -5
        } else if (keysRef.current.down && gameState.paddle2.y < canvas.height - gameState.paddle2.height) {
          gameState.paddle2.dy = 5
        } else {
          gameState.paddle2.dy = 0
        }
      }

      updateAI()

      gameState.paddle1.y += gameState.paddle1.dy
      gameState.paddle2.y += gameState.paddle2.dy

      // Maintenir les raquettes dans les limites
      gameState.paddle1.y = Math.max(0, Math.min(canvas.height - gameState.paddle1.height, gameState.paddle1.y))
      gameState.paddle2.y = Math.max(0, Math.min(canvas.height - gameState.paddle2.height, gameState.paddle2.y))

      // Mise à jour de la balle
      gameState.ball.x += gameState.ball.dx
      gameState.ball.y += gameState.ball.dy

      checkCollision()
    }

    const draw = () => {
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      drawNet()
      drawPaddle(gameState.paddle1.x, gameState.paddle1.y, gameState.paddle1.width, gameState.paddle1.height)
      drawPaddle(gameState.paddle2.x, gameState.paddle2.y, gameState.paddle2.width, gameState.paddle2.height)
      drawBall()

      ctx.fillStyle = '#fff'
      ctx.font = '48px monospace'
      ctx.textAlign = 'center'
      ctx.fillText(
        `${scoreRef.current.player1}     ${scoreRef.current.player2}`,
        canvas.width / 2,
        50
      )

      if (isPaused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.fillStyle = '#fff'
        ctx.font = '36px monospace'
        ctx.fillText('PAUSE', canvas.width / 2, canvas.height / 2)
      }
    }

    const gameLoop = () => {
      update()
      draw()
      requestAnimationFrame(gameLoop)
    }

    gameLoop()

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
          setIsPaused((prev) => !prev)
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
  }, [mode, player1AI, player2AI, isPaused, onMatchFinished])

  return (
    <div className="pong-game">
      <div className="pong-game__header">
        <button className="pong-game__back-button" onClick={onGameEnd}>
          Retour au menu
        </button>
        <div className="pong-game__controls">
          <p>Contrôles: W/S pour la gauche, ↑/↓ pour la droite, Espace pour pause</p>
        </div>
      </div>
      <canvas ref={canvasRef} className="pong-game__canvas"></canvas>
    </div>
  )
}

