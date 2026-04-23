'use client'

import Link from 'next/link'
import { signOut, useSession } from 'next-auth/react'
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
  const { data: session, status } = useSession()
  const [gameMode, setGameMode] = useState<GameMode | null>(null)
  const [player1AI, setPlayer1AI] = useState<string>('player')
  const [player2AI, setPlayer2AI] = useState<string>('player')
  const [leaderboard, setLeaderboard] = useState<Array<{ user: { username: string }; points: number }>>([])
  const [results, setResults] = useState<Array<{ id: string; scoreLeft: number; scoreRight: number; mode: string }>>([])
  const [activeGameId, setActiveGameId] = useState<string | null>(null)

  const fetchLeaderboard = async () => {
    const response = await fetch('/api/leaderboard')
    const data = await response.json()
    setLeaderboard(data.leaderboard ?? [])
  }

  const fetchResults = async () => {
    if (!session?.user?.id) return
    const response = await fetch('/api/results')
    if (!response.ok) return
    const data = await response.json()
    setResults(data.results ?? [])
  }

  const handleStartGame = async (mode: GameMode) => {
    const response = await fetch('/api/games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, player1AI, player2AI }),
    })
    if (response.ok) {
      const data = await response.json()
      setActiveGameId(data.game?.id ?? null)
    }
    setGameMode(mode)
  }

  const handleBack = () => {
    setGameMode(null)
    setActiveGameId(null)
  }

  const handleMatchFinished = async (result: { player1: number; player2: number }) => {
    if (!activeGameId) return
    await fetch(`/api/games/${activeGameId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'finish',
        winner: result.player1 > result.player2 ? 'left' : 'right',
      }),
    })
    fetchLeaderboard().catch(() => null)
    fetchResults().catch(() => null)
  }

  if (gameMode === 'ai-auto') {
    return (
      <div className="game-selector">
        <PongGame
          mode="ai-vs-ai"
          player1AI="random"
          player2AI="chaser"
          onGameEnd={handleBack}
          onMatchFinished={handleMatchFinished}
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
          onMatchFinished={handleMatchFinished}
        />
      </div>
    )
  }

  return (
    <div className="game-selector">
      <div className="game-selector__container">
        <h1 className="game-selector__title">PONG AI</h1>
        <div className="game-selector__auth">
          {status === 'authenticated' ? (
            <>
              <span>Connecté: {session.user?.name ?? session.user?.email}</span>
              <button className="game-selector__button" onClick={() => signOut()}>
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <Link className="game-selector__button" href="/login">
                Connexion
              </Link>
              <Link className="game-selector__button" href="/register">
                Créer un compte
              </Link>
            </>
          )}
        </div>
        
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
        <div className="game-selector__menu">
          <button className="game-selector__button" onClick={fetchLeaderboard}>
            Voir highscores
          </button>
          <button className="game-selector__button" onClick={fetchResults}>
            Voir mes résultats
          </button>
        </div>

        {leaderboard.length > 0 ? (
          <div className="game-selector__panel">
            <h2 className="game-selector__subtitle">Highscores</h2>
            {leaderboard.map((entry) => (
              <p key={`${entry.user.username}-${entry.points}`}>
                {entry.user.username}: {entry.points} pts
              </p>
            ))}
          </div>
        ) : null}

        {results.length > 0 ? (
          <div className="game-selector__panel">
            <h2 className="game-selector__subtitle">Mes derniers matchs</h2>
            {results.map((result) => (
              <p key={result.id}>
                {result.mode}: {result.scoreLeft} - {result.scoreRight}
              </p>
            ))}
          </div>
        ) : null}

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

