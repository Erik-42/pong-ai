import type { AIType, BallState, PaddleState } from '@/lib/server/game-engine/types'

export interface AIMoveContext {
  ball: BallState
  paddle: PaddleState
  canvasHeight: number
  targetX: number
}

function randomMove() {
  return Math.random() > 0.5 ? 1 : -1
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

export function getAIMove(aiType: AIType, context: AIMoveContext): number {
  switch (aiType) {
    case 'random':
      return randomMove()
    case 'chaser':
      return chaserMove(context)
    case 'predictive':
      return predictiveMove(context)
    case 'perfect':
      return perfectMove(context)
    default:
      return 0
  }
}
