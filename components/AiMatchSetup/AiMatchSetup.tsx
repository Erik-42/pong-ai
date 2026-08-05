'use client'

import { useMemo, useState } from 'react'
import './AiMatchSetup.css'

export interface AiOption {
  id: string
  name: string
  level: string
}

export const AI_MATCH_OPTIONS: AiOption[] = [
  { id: 'random', name: 'IA Aléatoire', level: 'FACILE' },
  { id: 'chaser', name: 'IA Poursuivante', level: 'MOYEN' },
  { id: 'predictive', name: 'IA Prédictive', level: 'DIFFICILE' },
  { id: 'perfect', name: 'IA Parfaite', level: 'EXTREME' },
]

type AiMatchSetupProps = {
  initialLeft?: string
  initialRight?: string
  busy?: boolean
  onBack: () => void
  onConfirm: (leftAi: string, rightAi: string) => void
}

function resolveAiId(id: string | undefined, fallback: string) {
  if (id && AI_MATCH_OPTIONS.some((ai) => ai.id === id)) {
    return id
  }
  return fallback
}

function findAi(id: string) {
  return AI_MATCH_OPTIONS.find((ai) => ai.id === id) ?? AI_MATCH_OPTIONS[0]
}

/**
 * Écran de sélection des IA pour un match IA vs IA (y compris une IA contre elle-même).
 */
export default function AiMatchSetup({
  initialLeft,
  initialRight,
  busy = false,
  onBack,
  onConfirm,
}: AiMatchSetupProps) {
  const [leftAi, setLeftAi] = useState(() =>
    resolveAiId(initialLeft, 'chaser')
  )
  const [rightAi, setRightAi] = useState(() =>
    resolveAiId(initialRight, 'predictive')
  )

  const left = useMemo(() => findAi(leftAi), [leftAi])
  const right = useMemo(() => findAi(rightAi), [rightAi])
  const sameAi = leftAi === rightAi

  return (
    <div className="ai-match-setup">
      <div className="ai-match-setup__container">
        <h1 className="ai-match-setup__title">IA vs IA</h1>
        <p className="ai-match-setup__hint">
          Choisis quelle IA joue à gauche et à droite. Tu peux mettre la même
          des deux côtés.
        </p>

        <div className="ai-match-setup__sides">
          <div className="ai-match-setup__side">
            <label className="ai-match-setup__label" htmlFor="ai-match-left">
              Raquette gauche
            </label>
            <select
              id="ai-match-left"
              className="ai-match-setup__select"
              value={leftAi}
              disabled={busy}
              onChange={(e) => setLeftAi(e.target.value)}
            >
              {AI_MATCH_OPTIONS.map((ai) => (
                <option key={ai.id} value={ai.id}>
                  {ai.name} ({ai.level})
                </option>
              ))}
            </select>
            <p className="ai-match-setup__level">{left.level}</p>
          </div>

          <div className="ai-match-setup__side">
            <label className="ai-match-setup__label" htmlFor="ai-match-right">
              Raquette droite
            </label>
            <select
              id="ai-match-right"
              className="ai-match-setup__select"
              value={rightAi}
              disabled={busy}
              onChange={(e) => setRightAi(e.target.value)}
            >
              {AI_MATCH_OPTIONS.map((ai) => (
                <option key={ai.id} value={ai.id}>
                  {ai.name} ({ai.level})
                </option>
              ))}
            </select>
            <p className="ai-match-setup__level">{right.level}</p>
          </div>
        </div>

        <p className="ai-match-setup__matchup" role="status">
          {left.name} vs {right.name}
          {sameAi ? (
            <span className="ai-match-setup__matchup-same">
              Même IA des deux côtés
            </span>
          ) : null}
        </p>

        <div className="ai-match-setup__actions">
          <button
            type="button"
            className="ai-match-setup__button ai-match-setup__button--ghost"
            disabled={busy}
            onClick={onBack}
          >
            Retour
          </button>
          <button
            type="button"
            className="ai-match-setup__button"
            disabled={busy}
            onClick={() => onConfirm(leftAi, rightAi)}
          >
            {busy ? 'Création…' : 'Lancer'}
          </button>
        </div>
      </div>
    </div>
  )
}
