'use client'

import { useState } from 'react'
import PongGame from '@/components/PongGame/PongGame'
import Stats from '@/components/Stats/Stats'
import './GameSelector.css'

type GameMode = 'player-vs-player' | 'player-vs-ai' | 'ai-vs-ai' | 'ai-auto'

interface AIOption {
  id: string
  name: string
  level: string
}

const AI_OPTIONS: AIOption[] = [
  { id: 'random', name: 'IA Aléatoire', level: 'FACILE' },
  { id: 'chaser', name: 'IA Poursuivante', level: 'MOYEN' },
  { id: 'predictive', name: 'IA Prédictive', level: 'DIFFICILE' },
  { id: 'perfect', name: 'IA Parfaite', level: 'EXTREME' },
]

export default function GameSelector() {
  const [gameMode, setGameMode] = useState<GameMode | null>(null)
  const [player1AI, setPlayer1AI] = useState<string>('player')
  const [player2AI, setPlayer2AI] = useState<string>('player')

  const handleStartGame = (mode: GameMode) => {
    setGameMode(mode)
  }

  const handleBack = () => {
    setGameMode(null)
  }

  if (gameMode === 'ai-auto') {
    return (
      <div className="game-selector">
        <PongGame
          mode="ai-vs-ai"
          player1AI="random"
          player2AI="chaser"
          onGameEnd={handleBack}
        />
      </div>
    )
  }

  if (gameMode) {
    return (
      <div className="game-selector">
        <PongGame
          mode={gameMode}
          player1AI={gameMode === 'ai-vs-ai' ? player1AI : gameMode === 'player-vs-ai' ? player1AI : 'player'}
          player2AI={gameMode === 'ai-vs-ai' || gameMode === 'player-vs-ai' ? player2AI : 'player'}
          onGameEnd={handleBack}
        />
      </div>
    )
  }

  return (
    <div className="game-selector">
      <div className="game-selector__container">
        <h1 className="game-selector__title">PONG AI</h1>
        
        <Stats />
        
        <div className="game-selector__menu">
          <button
            className="game-selector__button"
            onClick={() => handleStartGame('player-vs-player')}
          >
            Joueur vs Joueur
          </button>

          <button
            className="game-selector__button"
            onClick={() => handleStartGame('player-vs-ai')}
          >
            Joueur vs IA
          </button>

          <button
            className="game-selector__button"
            onClick={() => handleStartGame('ai-vs-ai')}
          >
            IA vs IA
          </button>

          <button
            className="game-selector__button"
            onClick={() => handleStartGame('ai-auto')}
          >
            Démo Auto
          </button>
        </div>

        {gameMode === null && (
          <div className="game-selector__ai-options">
            <div className="game-selector__ai-option">
              <label className="game-selector__label">Joueur 1:</label>
              <select
                className="game-selector__select"
                value={player1AI}
                onChange={(e) => setPlayer1AI(e.target.value)}
              >
                <option value="player">Humain</option>
                {AI_OPTIONS.map((ai) => (
                  <option key={ai.id} value={ai.id}>
                    {ai.name} ({ai.level})
                  </option>
                ))}
              </select>
            </div>

            <div className="game-selector__ai-option">
              <label className="game-selector__label">Joueur 2:</label>
              <select
                className="game-selector__select"
                value={player2AI}
                onChange={(e) => setPlayer2AI(e.target.value)}
              >
                <option value="player">Humain</option>
                {AI_OPTIONS.map((ai) => (
                  <option key={ai.id} value={ai.id}>
                    {ai.name} ({ai.level})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

