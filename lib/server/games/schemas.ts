import { z } from 'zod'

export const createGameBodySchema = z.object({
  mode: z.enum(['player-vs-player', 'player-vs-ai', 'ai-vs-ai', 'ai-auto']),
  player1AI: z
    .enum(['player', 'random', 'chaser', 'predictive', 'perfect'])
    .default('player'),
  player2AI: z
    .enum(['player', 'random', 'chaser', 'predictive', 'perfect'])
    .default('player'),
  /** Côté du créateur (humain) pour PvP / PvAI. */
  creatorSide: z.enum(['left', 'right']).optional().default('left'),
})

export const updateGameBodySchema = z.object({
  action: z.enum(['join', 'input', 'finish']),
  /** Optionnel pour `join` : le serveur choisit le siège libre (souvent `right`). */
  side: z.enum(['left', 'right']).optional(),
  up: z.boolean().optional(),
  down: z.boolean().optional(),
  /** Position Y de la raquette locale (évite le décalage client/serveur). */
  paddleY: z.number().finite().optional(),
})

export type CreateGameBody = z.infer<typeof createGameBodySchema>
export type UpdateGameBody = z.infer<typeof updateGameBodySchema>
