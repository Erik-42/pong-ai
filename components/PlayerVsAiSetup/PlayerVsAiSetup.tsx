'use client'

import { useMemo, useState } from 'react'
import {
  AI_MATCH_OPTIONS,
  findAiOption,
  resolveAiId,
} from '@/lib/client/ai-options'
import SidePicker, { type PlaySide } from '@/components/SidePicker/SidePicker'
import './PlayerVsAiSetup.css'

type PlayerVsAiSetupProps = {
  initialOpponent?: string
  busy?: boolean
  onBack: () => void
  onConfirm: (opponentAi: string, creatorSide: PlaySide) => void
}

/**
 * Écran de sélection de l’adversaire IA et du côté pour Joueur vs IA.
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
  const [creatorSide, setCreatorSide] = useState<PlaySide>('left')

  const opponent = useMemo(() => findAiOption(opponentAi), [opponentAi])
  const opponentSideLabel = creatorSide === 'left' ? 'droite' : 'gauche'

  return (
    <div className="player-vs-ai-setup">
      <div className="player-vs-ai-setup__container">
        <h1 className="player-vs-ai-setup__title">Joueur vs IA</h1>
        <p className="player-vs-ai-setup__hint">
          Choisis ton côté et l’IA adverse.
        </p>

        <SidePicker
          value={creatorSide}
          disabled={busy}
          name="pvia-side"
          onChange={setCreatorSide}
        />

        <div className="player-vs-ai-setup__side">
          <label
            className="player-vs-ai-setup__label"
            htmlFor="player-vs-ai-opponent"
          >
            Adversaire (raquette {opponentSideLabel})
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
          {creatorSide === 'left'
            ? `Toi vs ${opponent.name}`
            : `${opponent.name} vs Toi`}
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
            onClick={() => onConfirm(opponentAi, creatorSide)}
          >
            {busy ? 'Création…' : 'Lancer'}
          </button>
        </div>
      </div>
    </div>
  )
}
