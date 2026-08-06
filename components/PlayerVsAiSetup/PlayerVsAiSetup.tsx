'use client'

import { useMemo, useState } from 'react'
import {
  AI_MATCH_OPTIONS,
  findAiOption,
  resolveAiId,
} from '@/lib/client/ai-options'
import './PlayerVsAiSetup.css'

type PlayerVsAiSetupProps = {
  initialOpponent?: string
  busy?: boolean
  onBack: () => void
  onConfirm: (opponentAi: string) => void
}

/**
 * Écran de sélection de l’adversaire IA pour Joueur vs IA.
 */
export default function PlayerVsAiSetup({
  initialOpponent,
  busy = false,
  onBack,
  onConfirm,
}: PlayerVsAiSetupProps) {
  const [opponentAi, setOpponentAi] = useState(() =>
    resolveAiId(initialOpponent, 'chaser')
  )

  const opponent = useMemo(() => findAiOption(opponentAi), [opponentAi])

  return (
    <div className="player-vs-ai-setup">
      <div className="player-vs-ai-setup__container">
        <h1 className="player-vs-ai-setup__title">Joueur vs IA</h1>
        <p className="player-vs-ai-setup__hint">
          Choisis contre quelle IA tu veux jouer. Tu contrôles la raquette
          gauche.
        </p>

        <div className="player-vs-ai-setup__side">
          <label
            className="player-vs-ai-setup__label"
            htmlFor="player-vs-ai-opponent"
          >
            Adversaire (raquette droite)
          </label>
          <select
            id="player-vs-ai-opponent"
            className="player-vs-ai-setup__select"
            value={opponentAi}
            disabled={busy}
            onChange={(e) => setOpponentAi(e.target.value)}
          >
            {AI_MATCH_OPTIONS.map((ai) => (
              <option key={ai.id} value={ai.id}>
                {ai.name} ({ai.level})
              </option>
            ))}
          </select>
          <p className="player-vs-ai-setup__level">{opponent.level}</p>
        </div>

        <p className="player-vs-ai-setup__matchup" role="status">
          Toi vs {opponent.name}
        </p>

        <div className="player-vs-ai-setup__actions">
          <button
            type="button"
            className="player-vs-ai-setup__button player-vs-ai-setup__button--ghost"
            disabled={busy}
            onClick={onBack}
          >
            Retour
          </button>
          <button
            type="button"
            className="player-vs-ai-setup__button"
            disabled={busy}
            onClick={() => onConfirm(opponentAi)}
          >
            {busy ? 'Création…' : 'Lancer'}
          </button>
        </div>
      </div>
    </div>
  )
}
