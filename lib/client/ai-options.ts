export interface AiOption {
  id: string
  name: string
  level: string
}

/** Options IA partagées (PvIA, IAvIA, labels). */
export const AI_MATCH_OPTIONS: AiOption[] = [
  { id: 'random', name: 'IA Aléatoire', level: 'FACILE' },
  { id: 'chaser', name: 'IA Poursuivante', level: 'MOYEN' },
  { id: 'predictive', name: 'IA Prédictive', level: 'DIFFICILE' },
  { id: 'perfect', name: 'IA Parfaite', level: 'EXTREME' },
]

export function resolveAiId(id: string | undefined, fallback: string) {
  if (id && AI_MATCH_OPTIONS.some((ai) => ai.id === id)) {
    return id
  }
  return fallback
}

export function findAiOption(id: string) {
  return AI_MATCH_OPTIONS.find((ai) => ai.id === id) ?? AI_MATCH_OPTIONS[0]
}
