import type { AIType } from '@/lib/server/game-engine/types'

/** Matchups démo à force comparable (évite un favori permanent). */
const DEMO_MATCHUPS: Array<[AIType, AIType]> = [
  ['chaser', 'chaser'],
  ['predictive', 'predictive'],
  ['chaser', 'predictive'],
  ['predictive', 'chaser'],
  ['random', 'chaser'],
  ['chaser', 'random'],
  ['random', 'predictive'],
  ['predictive', 'random'],
  ['random', 'random'],
]

/**
 * Tire un duo d’IA pour la démo : chaque match peut tourner
 * dans un sens ou l’autre.
 */
export function pickDemoAiPair(): { player1AI: AIType; player2AI: AIType } {
  const pair = DEMO_MATCHUPS[Math.floor(Math.random() * DEMO_MATCHUPS.length)]
  // 50 % d’inversion de côtés pour brouiller encore le résultat
  if (Math.random() < 0.5) {
    return { player1AI: pair[1], player2AI: pair[0] }
  }
  return { player1AI: pair[0], player2AI: pair[1] }
}
