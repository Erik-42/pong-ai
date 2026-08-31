import type { AIType, BallState, PaddleState } from '@/lib/server/game-engine/types'

export interface AIMoveContext {
  ball: BallState
  paddle: PaddleState
  canvasHeight: number
  /** X cible de la raquette (COURT_PAD_X à gauche, width-COURT_PAD_X à droite). */
  targetX: number
}

/** Pseudo-aléatoire stable ~4 Hz (évite le flip 60×/s). */
function timeNoise(periodMs: number, salt = 0) {
  const bucket = Math.floor(Date.now() / periodMs) + salt
  const t = Math.sin(bucket * 12.9898) * 43758.5453
  return t - Math.floor(t)
}

/**
 * IA facile : suit la balle avec imprécision, sans rester figée.
 */
function randomMove({ ball, paddle, targetX }: AIMoveContext) {
  const center = paddle.y + paddle.height / 2
  const mood = timeNoise(220, Math.round(targetX))
  // Deadzone modérée — assez pour rater parfois, pas pour paraître bloquée
  const deadzone = 10 + mood * 18
  const comingToward =
    (targetX < 100 && ball.vx < 0) || (targetX > 100 && ball.vx > 0)

  // Si la balle s’éloigne : recentrer lentement (évite de rester coin haut/bas)
  if (!comingToward) {
    const mid = 300
    if (center < mid - 40) {
      return 1
    }
    if (center > mid + 40) {
      return -1
    }
    // petite dérive aléatoire
    if (mood < 0.2) {
      return 0
    }
    return mood < 0.6 ? 1 : -1
  }

  // ~8 % erreur de sens
  if (mood < 0.08) {
    return center < ball.y ? -1 : 1
  }

  if (center < ball.y - deadzone) {
    return 1
  }
  if (center > ball.y + deadzone) {
    return -1
  }
  return 0
}

function chaserMove({ ball, paddle }: AIMoveContext) {
  const center = paddle.y + paddle.height / 2
  if (center < ball.y - 6) {
    return 1
  }
  if (center > ball.y + 6) {
    return -1
  }
  return 0
}

function predictiveMove({ ball, paddle, canvasHeight, targetX }: AIMoveContext) {
  let predictedX = ball.x
  let predictedY = ball.y
  let vx = ball.vx
  let vy = ball.vy

  const comingToward =
    (targetX < 100 && vx < 0) || (targetX > 100 && vx > 0)

  if (!comingToward) {
    const mid = canvasHeight / 2
    const center = paddle.y + paddle.height / 2
    if (center < mid - 10) {
      return 1
    }
    if (center > mid + 10) {
      return -1
    }
    return 0
  }

  for (let i = 0; i < 360; i += 1) {
    predictedX += vx
    predictedY += vy

    if (predictedY <= ball.radius || predictedY >= canvasHeight - ball.radius) {
      vy *= -1
    }

    if ((vx < 0 && predictedX <= targetX) || (vx > 0 && predictedX >= targetX)) {
      break
    }
  }

  const center = paddle.y + paddle.height / 2
  if (center < predictedY - 5) {
    return 1
  }
  if (center > predictedY + 5) {
    return -1
  }
  return 0
}

function perfectMove(context: AIMoveContext) {
  return predictiveMove(context)
}

export function getAIMove(
  aiType: AIType,
  context: AIMoveContext,
  options?: { demoChaos?: boolean }
): number {
  let direction = 0
  switch (aiType) {
    case 'random':
      direction = randomMove(context)
      break
    case 'chaser':
      direction = chaserMove(context)
      break
    case 'predictive':
      direction = predictiveMove(context)
      break
    case 'perfect':
      direction = perfectMove(context)
      break
    default:
      direction = 0
  }

  // Démo : erreurs volontaires pour que chaque camp puisse gagner.
  if (options?.demoChaos && Math.random() < 0.11) {
    if (direction === 0) {
      return Math.random() < 0.5 ? 1 : -1
    }
    return -direction
  }

  return direction
}
