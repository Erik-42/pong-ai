'use client'

import Link from 'next/link'
import { signOut, useSession } from 'next-auth/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import Lobby from '@/components/Lobby/Lobby'
import MatchResult from '@/components/MatchResult/MatchResult'
import PongGame from '@/components/PongGame/PongGame'
import ThemeToggle from '@/components/ThemeToggle/ThemeToggle'
import type { MatchFinishedPayload, PongApiMode } from '@/types/pong-ui'
import Stats from '@/components/Stats/Stats'
import './GameSelector.css'

type GameMode = PongApiMode
type Screen = 'menu' | 'lobby' | 'game' | 'result'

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

function mapModeToPongProps(mode: GameMode) {
  if (mode === 'ai-auto') {
    return {
      mode: 'ai-vs-ai' as const,
      player1AI: 'chaser',
      player2AI: 'predictive',
    }
  }
  if (mode === 'ai-vs-ai') {
    return { mode: 'ai-vs-ai' as const, player1AI: undefined, player2AI: undefined }
  }
  if (mode === 'player-vs-ai') {
    return { mode: 'player-vs-ai' as const, player1AI: undefined, player2AI: undefined }
  }
  return { mode: 'player-vs-player' as const, player1AI: undefined, player2AI: undefined }
}

function clearGameIdFromUrl() {
  if (typeof window === 'undefined') {
    return
  }
  const url = new URL(window.location.href)
  if (!url.searchParams.has('gameId')) {
    return
  }
  url.searchParams.delete('gameId')
  const next = `${url.pathname}${url.search}${url.hash}`
  window.history.replaceState({}, '', next)
}

export default function GameSelector() {
  const { data: session, status } = useSession()
  const [screen, setScreen] = useState<Screen>('menu')
  const [gameMode, setGameMode] = useState<GameMode | null>(null)
  const [player1AI, setPlayer1AI] = useState<string>('player')
  const [player2AI, setPlayer2AI] = useState<string>('player')
  const [leaderboard, setLeaderboard] = useState<
    Array<{ user: { username: string }; points: number }>
  >([])
  const [results, setResults] = useState<
    Array<{ id: string; scoreLeft: number; scoreRight: number; mode: string }>
  >([])
  const [activeGameId, setActiveGameId] = useState<string | null>(null)
  const [demoRestartPending, setDemoRestartPending] = useState(false)
  const [menuError, setMenuError] = useState<string | null>(null)
  const [lastResult, setLastResult] = useState<MatchFinishedPayload | null>(null)
  const [replayBusy, setReplayBusy] = useState(false)
  const deepLinkHandled = useRef(false)

  const fetchLeaderboard = useCallback(async () => {
    const response = await fetch('/api/leaderboard')
    const data = await response.json()
    setLeaderboard(data.leaderboard ?? [])
  }, [])

  const fetchResults = useCallback(async () => {
    if (!session?.user?.id) return
    const response = await fetch('/api/results')
    if (!response.ok) return
    const data = await response.json()
    setResults(data.results ?? [])
  }, [session?.user?.id])

  const enterPvpMatch = useCallback((gameId: string) => {
    setMenuError(null)
    setActiveGameId(gameId)
    setGameMode('player-vs-player')
    setScreen('game')
    clearGameIdFromUrl()
  }, [])

  const handleStartGame = async (mode: GameMode) => {
    if (mode === 'player-vs-player') {
      setMenuError(null)
      setScreen('lobby')
      return
    }

    setMenuError(null)

    // PvIA : forcer une IA à droite si le select est encore sur « Humain ».
    const resolvedP1 =
      mode === 'ai-auto'
        ? 'chaser'
        : mode === 'player-vs-ai'
          ? 'player'
          : player1AI
    const resolvedP2 =
      mode === 'ai-auto'
        ? 'predictive'
        : mode === 'player-vs-ai'
          ? player2AI === 'player'
            ? 'chaser'
            : player2AI
          : player2AI

    const body =
      mode === 'ai-auto'
        ? { mode, player1AI: 'chaser', player2AI: 'predictive' }
        : { mode, player1AI: resolvedP1, player2AI: resolvedP2 }

    const response = await fetch('/api/games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    const errJson = await response.json().catch(() => ({}))

    if (!response.ok) {
      setMenuError(
        typeof errJson.error === 'string'
          ? errJson.error
          : `Impossible de créer la partie (${response.status}).`
      )
      return
    }

    setActiveGameId(errJson.game?.id ?? null)
    setGameMode(mode)
    setScreen('game')
  }

  const handleBack = () => {
    setGameMode(null)
    setActiveGameId(null)
    setDemoRestartPending(false)
    setMenuError(null)
    setLastResult(null)
    setReplayBusy(false)
    setScreen('menu')
    clearGameIdFromUrl()
  }

  const handleRestartDemo = useCallback(async () => {
    const previousId = activeGameId
    setDemoRestartPending(true)
    if (previousId) {
      await fetch(`/api/games/${previousId}`, { method: 'DELETE' }).catch(() => null)
    }
    const response = await fetch('/api/games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'ai-auto',
        player1AI: 'chaser',
        player2AI: 'predictive',
      }),
    })
    const errJson = await response.json().catch(() => ({}))
    if (!response.ok) {
      setDemoRestartPending(false)
      return false
    }
    setActiveGameId(errJson.game?.id ?? null)
    setGameMode('ai-auto')
    setDemoRestartPending(false)
    setScreen('game')
    return true
  }, [activeGameId])

  const handleMatchFinished = useCallback(
    async (payload: MatchFinishedPayload) => {
      if (payload.gameId) {
        await fetch(`/api/games/${payload.gameId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'finish',
          }),
        })
      }
      fetchLeaderboard().catch(() => null)
      fetchResults().catch(() => null)
      setLastResult(payload)
      setScreen('result')
    },
    [fetchLeaderboard, fetchResults]
  )

  const handleReplay = useCallback(async () => {
    if (!lastResult) {
      return
    }
    const mode = lastResult.mode
    setReplayBusy(true)
    setMenuError(null)

    try {
      if (mode === 'player-vs-player') {
        setLastResult(null)
        setActiveGameId(null)
        setGameMode(null)
        setScreen('lobby')
        return
      }

      if (mode === 'ai-auto') {
        setLastResult(null)
        const ok = await handleRestartDemo()
        if (!ok) {
          setMenuError('Impossible de relancer la démo.')
          setScreen('menu')
        }
        return
      }

      const response = await fetch('/api/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          player1AI: mode === 'player-vs-ai' ? 'player' : player1AI,
          player2AI:
            mode === 'player-vs-ai' && player2AI === 'player'
              ? 'chaser'
              : player2AI,
        }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setMenuError(
          typeof data.error === 'string'
            ? data.error
            : 'Impossible de relancer la partie.'
        )
        setLastResult(null)
        setScreen('menu')
        return
      }

      setLastResult(null)
      setActiveGameId(data.game?.id ?? null)
      setGameMode(mode)
      setScreen('game')
    } finally {
      setReplayBusy(false)
    }
  }, [lastResult, handleRestartDemo, player1AI, player2AI])

  useEffect(() => {
    if (status === 'loading' || deepLinkHandled.current) {
      return
    }
    if (typeof window === 'undefined') {
      return
    }

    const params = new URLSearchParams(window.location.search)
    const gameId = params.get('gameId')?.trim()
    if (!gameId) {
      return
    }

    if (status !== 'authenticated') {
      setMenuError('Connecte-toi pour rejoindre cette partie PvP.')
      return
    }

    deepLinkHandled.current = true

    const joinFromLink = async () => {
      setMenuError(null)
      try {
        const res = await fetch(`/api/games/${encodeURIComponent(gameId)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'join', side: 'right' }),
        })
        const data = (await res.json()) as { error?: string }
        if (!res.ok) {
          setMenuError(data.error ?? 'Impossible de rejoindre via le lien.')
          deepLinkHandled.current = false
          return
        }
        enterPvpMatch(gameId)
      } catch {
        setMenuError('Impossible de rejoindre via le lien.')
        deepLinkHandled.current = false
      }
    }

    void joinFromLink()
  }, [status, enterPvpMatch])

  if (screen === 'lobby') {
    return (
      <Lobby
        currentUserId={session?.user?.id}
        onBack={handleBack}
        onEnterMatch={enterPvpMatch}
      />
    )
  }

  if (screen === 'result' && lastResult) {
    return (
      <MatchResult
        result={lastResult}
        onBackToMenu={handleBack}
        onReplay={() => void handleReplay()}
        replayBusy={replayBusy}
      />
    )
  }

  if (screen === 'game' && gameMode) {
    const { mode: pongMode, player1AI: p1, player2AI: p2 } = mapModeToPongProps(gameMode)
    const resolvedP1 =
      gameMode === 'ai-auto'
        ? 'chaser'
        : gameMode === 'ai-vs-ai'
          ? player1AI
          : gameMode === 'player-vs-ai'
            ? player1AI
            : 'player'
    const resolvedP2 =
      gameMode === 'ai-auto'
        ? 'predictive'
        : gameMode === 'ai-vs-ai' || gameMode === 'player-vs-ai'
          ? player2AI
          : 'player'

    return (
      <div className="game-selector">
        {demoRestartPending || !activeGameId ? (
          <div className="game-selector__demo-restart-panel">
            <button type="button" className="game-selector__button" onClick={handleBack}>
              Retour au menu
            </button>
            <p className="game-selector__demo-restart" role="status">
              {demoRestartPending
                ? 'Relance de la démo…'
                : 'Préparation de la partie…'}
            </p>
          </div>
        ) : (
          <PongGame
            key={activeGameId}
            gameId={activeGameId}
            userId={session?.user?.id}
            apiMode={gameMode}
            mode={pongMode}
            player1AI={resolvedP1}
            player2AI={resolvedP2}
            onGameEnd={handleBack}
            onMatchFinished={handleMatchFinished}
            onRestartDemo={
              gameMode === 'ai-auto'
                ? () => {
                    void handleRestartDemo()
                  }
                : undefined
            }
          />
        )}
      </div>
    )
  }

  return (
    <div className="game-selector">
      <div className="game-selector__container">
        <h1 className="game-selector__title">PONG AI</h1>

        <div className="game-selector__toolbar">
          <ThemeToggle />
        </div>

        {status !== 'authenticated' ? (
          <div className="game-selector__demo-cta">
            <button
              type="button"
              className="game-selector__button game-selector__button--demo-hero"
              onClick={() => void handleStartGame('ai-auto')}
            >
              Démo Auto
            </button>
          </div>
        ) : null}

        <div className="game-selector__auth">
          {status === 'authenticated' ? (
            <>
              <span className="game-selector__user">
                Connecté : {session.user?.name ?? session.user?.email}
              </span>
              <button type="button" className="game-selector__button" onClick={() => signOut()}>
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

        {menuError ? <div className="game-selector__error">{menuError}</div> : null}

        <Stats />

        {status === 'authenticated' ? (
          <div className="game-selector__menu">
            <button
              type="button"
              className="game-selector__button"
              onClick={() => void handleStartGame('player-vs-player')}
            >
              Joueur vs Joueur
            </button>

            <button
              type="button"
              className="game-selector__button"
              onClick={() => void handleStartGame('player-vs-ai')}
            >
              Joueur vs IA
            </button>

            <button
              type="button"
              className="game-selector__button"
              onClick={() => void handleStartGame('ai-vs-ai')}
            >
              IA vs IA
            </button>

            <button
              type="button"
              className="game-selector__button"
              onClick={() => void handleStartGame('ai-auto')}
            >
              Démo Auto
            </button>
          </div>
        ) : null}
        <div className="game-selector__menu">
          <button type="button" className="game-selector__button" onClick={fetchLeaderboard}>
            Voir highscores
          </button>
          {status === 'authenticated' ? (
            <button type="button" className="game-selector__button" onClick={fetchResults}>
              Voir mes résultats
            </button>
          ) : null}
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

        {status === 'authenticated' ? (
          <div className="game-selector__ai-options">
            <div className="game-selector__ai-option">
              <label className="game-selector__label" htmlFor="pong-player1">
                Joueur 1 :
              </label>
              <select
                id="pong-player1"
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
              <label className="game-selector__label" htmlFor="pong-player2">
                Joueur 2 :
              </label>
              <select
                id="pong-player2"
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
        ) : null}
      </div>
    </div>
  )
}
