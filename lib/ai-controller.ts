import { PONG_PACE } from '@/lib/game-pace'

interface Ball {
  x: number
  y: number
  dx: number
  dy: number
  radius: number
  speed: number
}

interface Paddle {
  x: number
  y: number
  width: number
  height: number
  dy: number
}

export class AIController {
  getMove(aiType: string, ball: Ball, paddle: Paddle, canvasHeight: number): number {
    switch (aiType) {
      case 'random':
        return this.randomAI(paddle, canvasHeight)
      case 'chaser':
        return this.chaserAI(ball, paddle, canvasHeight)
      case 'predictive':
        return this.predictiveAI(ball, paddle, canvasHeight)
      case 'perfect':
        return this.perfectAI(ball, paddle, canvasHeight)
      default:
        return 0
    }
  }

  private randomAI(_paddle: Paddle, _canvasHeight: number): number {
    const s = Math.round(PONG_PACE.paddleSpeed * 0.55)
    if (Math.random() < 0.5) {
      return s
    }
    return -s
  }

  private chaserAI(ball: Ball, paddle: Paddle, canvasHeight: number): number {
    const step = Math.round(PONG_PACE.paddleSpeed * 0.85)
    const paddleCenter = paddle.y + paddle.height / 2
    const ballCenter = ball.y

    if (paddleCenter < ballCenter - 5) {
      return step
    } else if (paddleCenter > ballCenter + 5) {
      return -step
    }
    return 0
  }

  private predictiveAI(ball: Ball, paddle: Paddle, canvasHeight: number): number {
    // Prédit où la balle va aller
    const paddleCenter = paddle.y + paddle.height / 2

    // Calcule la position prédite de la balle
    let predictedY = ball.y
    let predictedX = ball.x
    let dx = ball.dx
    let dy = ball.dy

    // Simule le mouvement jusqu'à ce que la balle atteigne la position X de la raquette
    while (predictedX > paddle.x + paddle.width && Math.abs(dx) > 0.1) {
      predictedX += dx
      predictedY += dy

      // Réflexion sur les murs
      if (predictedY <= 0 || predictedY >= canvasHeight) {
        dy = -dy
      }

      // Réduit progressivement la vitesse pour le réalisme
      dx *= 0.99
    }

    const step = Math.round(PONG_PACE.paddleSpeed * 1.1)
    if (paddleCenter < predictedY - 5) {
      return step
    } else if (paddleCenter > predictedY + 5) {
      return -step
    }
    return 0
  }

  private perfectAI(ball: Ball, paddle: Paddle, canvasHeight: number): number {
    // IA parfaite - prédiction exacte et mouvement optimal
    const paddleCenter = paddle.y + paddle.height / 2

    // Prédit exactement où la balle sera
    let predictedY = ball.y
    let predictedX = ball.x
    let dx = ball.dx
    let dy = ball.dy
    let bounces = 0

    // Simule jusqu'à atteindre la raquette ou faire trop de rebonds
    while (predictedX > paddle.x + paddle.width && Math.abs(dx) > 0.1 && bounces < 10) {
      predictedX += dx
      predictedY += dy

      // Réflexion sur les murs
      if (predictedY <= 0 || predictedY >= canvasHeight) {
        dy = -dy
        bounces++
      }
    }

    const targetY = predictedY - paddle.height / 2
    const step = Math.round(PONG_PACE.paddleSpeed * 1.25)

    if (paddle.y < targetY - 2) {
      return step
    } else if (paddle.y > targetY + 2) {
      return -step
    }
    return 0
  }
}

