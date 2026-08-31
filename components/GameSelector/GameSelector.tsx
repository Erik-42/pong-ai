'use client'

import Link from 'next/link'
import { signOut, useSession } from 'next-auth/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import Modal from '@/components/Modal/Modal'
import LeaderboardList from '@/components/LeaderboardList/LeaderboardList'
import ResultsList from '@/components/ResultsList/ResultsList'
import BrandTitle from '@/components/BrandTitle/BrandTitle'
import GameControlsHint from '@/components/GameControlsHint/GameControlsHint'
import LiveActivity from '@/components/LiveActivity/LiveActivity'
import Stats from '@/components/Stats/Stats'
import type { MatchFinishedPayload, PongApiMode } from '@/types/pong-ui'
import { pickDemoAiPair } from '@/lib/demo-ai-pair'
import { useLazyDefault } from '@/lib/client/useLazyDefault'
import './GameSelector.css'

function ScreenLoading() {
  return (
    <p className="game-selector__loading" role="status">
      Chargement…
    </p>
  )
}

type GameMode = PongApiMode
type Screen = 'menu' | 'lobby' | 'ai-setup' | 'pvia-setup' | 'game' | 'result'

function mapModeToPongProps(mode: GameMode) {
  if (mode === 'ai-auto') {
    const pair = pickDemoAiPair()
    return {
      mode: 'ai-vs-ai' as const,
      player1AI: pair.player1AI,
      player2AI: pair.player2AI,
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
  const [player1AI, setPlayer1AI] = useState<string>('chaser')
  const [player2AI, setPlayer2AI] = useState<string>('predictive')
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
  const [aiSetupBusy, setAiSetupBusy] = useState(false)
  const [leaderboardOpen, setLeaderboardOpen] = useState(false)
  const [resultsOpen, setResultsOpen] = useState(false)
  const [scoresLoading, setScoresLoading] = useState<'leaderboard' | 'results' | null>(
    null
  )
  const deepLinkHandled = useRef(false)

  const Lobby = useLazyDefault(
    screen === 'lobby',
    () => import('@/components/Lobby/Lobby')
  )
  const AiMatchSetup = useLazyDefault(
    screen === 'ai-setup',
    () => import('@/components/AiMatchSetup/AiMatchSetup')
  )
  const PlayerVsAiSetup = useLazyDefault(
    screen === 'pvia-setup',
    () => import('@/components/PlayerVsAiSetup/PlayerVsAiSetup')
  )
  const MatchResult = useLazyDefault(
    screen === 'result',
    () => import('@/components/MatchResult/MatchResult')
  )
  const PongGame = useLazyDefault(
    screen === 'game',
    () => import('@/components/PongGame/PongGame')
  )

  const openLeaderboard = useCallback(() => {
    setLeaderboardOpen(true)
    setScoresLoading('leaderboard')
    void fetch('/api/leaderboard')
      .then(async (response) => {
        const data = await response.json()
        setLeaderboard(data.leaderboard ?? [])
      })
      .catch(() => {
        setLeaderboard([])
      })
      .finally(() => {
        setScoresLoading(null)
      })
  }, [])

  const openResults = useCallback(() => {
    if (!session?.user?.id) {
      return
    }
    setResultsOpen(true)
    setScoresLoading('results')
    void fetch('/api/results')
      .then(async (response) => {
        if (!response.ok) {
          setResults([])
          return
        }
        const data = await response.json()
        setResults(data.results ?? [])
      })
      .catch(() => {
        setResults([])
      })
      .finally(() => {
        setScoresLoading(null)
      })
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

    if (mode === 'ai-vs-ai') {
      setMenuError(null)
      setGameMode('ai-vs-ai')
      setScreen('ai-setup')
      return
    }

    if (mode === 'player-vs-ai') {
      setMenuError(null)
      setGameMode('player-vs-ai')
      setScreen('pvia-setup')
      return
    }

    setMenuError(null)

    const body =
      mode === 'ai-auto'
        ? { mode, ...pickDemoAiPair() }
        : { mode, player1AI: player1AI, player2AI: player2AI }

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

  const handleConfirmAiMatch = async (leftAi: string, rightAi: string) => {
    setAiSetupBusy(true)
    setMenuError(null)
    setPlayer1AI(leftAi)
    setPlayer2AI(rightAi)

    try {
      const response = await fetch('/api/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'ai-vs-ai',
          player1AI: leftAi,
          player2AI: rightAi,
        }),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        setMenuError(
          typeof data.error === 'string'
            ? data.error
            : `Impossible de créer la partie (${response.status}).`
        )
        setScreen('menu')
        return
      }

      setActiveGameId(data.game?.id ?? null)
      setGameMode('ai-vs-ai')
      setScreen('game')
    } finally {
      setAiSetupBusy(false)
    }
  }

  const handleConfirmPlayerVsAi = async (
    opponentAi: string,
    creatorSide: 'left' | 'right' = 'left'
  ) => {
    setAiSetupBusy(true)
    setMenuError(null)
    setPlayer1AI(creatorSide === 'left' ? 'player' : opponentAi)
    setPlayer2AI(creatorSide === 'left' ? opponentAi : 'player')

    try {
      const response = await fetch('/api/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'player-vs-ai',
          player1AI: creatorSide === 'left' ? 'player' : opponentAi,
          player2AI: creatorSide === 'left' ? opponentAi : 'player',
          creatorSide,
        }),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        setMenuError(
          typeof data.error === 'string'
            ? data.error
            : `Impossible de créer la partie (${response.status}).`
        )
        setScreen('menu')
        return
      }

      setActiveGameId(data.game?.id ?? null)
      setGameMode('player-vs-ai')
      setScreen('game')
    } finally {
      setAiSetupBusy(false)
    }
  }

  const handleBack = () => {
    const abandonId = screen === 'game' ? activeGameId : null

    setGameMode(null)
    setActiveGameId(null)
    setDemoRestartPending(false)
    setMenuError(null)
    setLastResult(null)
    setReplayBusy(false)
    setAiSetupBusy(false)
    setScreen('menu')
    clearGameIdFromUrl()

    // Quitter une partie en cours : retire du store live (sinon elle reste « en cours »)
    if (abandonId) {
      void fetch(`/api/games/${encodeURIComponent(abandonId)}`, {
        method: 'DELETE',
      }).catch(() => null)
    }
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
        ...pickDemoAiPair(),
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
      setLastResult(payload)
      setScreen('result')
    },
    []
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

      if (mode === 'player-vs-ai') {
        setLastResult(null)
        setGameMode('player-vs-ai')
        setScreen('pvia-setup')
        return
      }

      if (mode === 'ai-vs-ai') {
        setLastResult(null)
        setGameMode('ai-vs-ai')
        setScreen('ai-setup')
        return
      }

      const response = await fetch('/api/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          player1AI,
          player2AI,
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
          body: JSON.stringify({ action: 'join' }),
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
    if (!Lobby) {
      return <ScreenLoading />
    }
    return (
      <Lobby
        currentUserId={session?.user?.id}
        onBack={handleBack}
        onEnterMatch={enterPvpMatch}
      />
    )
  }

  if (screen === 'ai-setup') {
    if (!AiMatchSetup) {
      return <ScreenLoading />
    }
    return (
      <AiMatchSetup
        initialLeft={player1AI}
        initialRight={player2AI}
        busy={aiSetupBusy}
        onBack={handleBack}
        onConfirm={(leftAi, rightAi) => {
          void handleConfirmAiMatch(leftAi, rightAi)
        }}
      />
    )
  }

  if (screen === 'pvia-setup') {
    if (!PlayerVsAiSetup) {
      return <ScreenLoading />
    }
    return (
      <PlayerVsAiSetup
        initialOpponent={player2AI === 'player' ? 'chaser' : player2AI}
        busy={aiSetupBusy}
        onBack={handleBack}
        onConfirm={(opponentAi, creatorSide) => {
          void handleConfirmPlayerVsAi(opponentAi, creatorSide)
        }}
      />
    )
  }

  if (screen === 'result' && lastResult) {
    if (!MatchResult) {
      return <ScreenLoading />
    }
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
        ? p1
        : gameMode === 'ai-vs-ai'
          ? player1AI
          : gameMode === 'player-vs-ai'
            ? 'player'
            : 'player'
    const resolvedP2 =
      gameMode === 'ai-auto'
        ? p2
        : gameMode === 'ai-vs-ai' || gameMode === 'player-vs-ai'
          ? player2AI
          : 'player'

    return (
      <div className="game-selector game-selector--game">
        {demoRestartPending || !activeGameId || !PongGame ? (
          <div className="game-selector__demo-restart-panel">
            <button type="button" className="game-selector__button" onClick={handleBack}>
              Retour au menu
            </button>
            <p className="game-selector__demo-restart" role="status">
              {demoRestartPending
                ? 'Relance de la démo…'
                : !PongGame
                  ? 'Chargement du jeu…'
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
      <div className="game-selector__layout">
        <header className="game-selector__header">
          <BrandTitle size="menu" href="/" />

          {status !== 'authenticated' ? (
            <div className="game-selector__demo-cta">
              <button
                type="button"
                className="game-selector__button game-selector__button--demo-hero"
                onClick={() => void handleStartGame('ai-auto')}
              >
                Mode Démo
              </button>
            </div>
          ) : null}

          <div className="game-selector__auth">
            {status === 'authenticated' ? (
              <>
                <span className="game-selector__user">
                  Connecté : {session.user?.name ?? session.user?.email}
                </span>
                <button
                  type="button"
                  className="game-selector__button game-selector__button--logout"
                  onClick={() => signOut()}
                >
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
        </header>

        <div className="game-selector__body">
          <div className="game-selector__aside game-selector__aside--stats">
            <Stats />
          </div>

          <div className="game-selector__main">
            {status === 'authenticated' ? (
              <div className="game-selector__menu">
                <button
                  type="button"
                  className="game-selector__button"
                  onClick={() => void handleStartGame('ai-auto')}
                >
                  Mode Démo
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
                  onClick={() => void handleStartGame('player-vs-ai')}
                >
                  Joueur vs IA
                </button>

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
                  disabled={scoresLoading !== null}
                  onClick={() => void openResults()}
                >
                  {scoresLoading === 'results'
                    ? 'Chargement…'
                    : 'Mes résultats'}
                </button>

                <button
                  type="button"
                  className="game-selector__button"
                  disabled={scoresLoading !== null}
                  onClick={() => void openLeaderboard()}
                >
                  {scoresLoading === 'leaderboard'
                    ? 'Chargement…'
                    : 'Highscores'}
                </button>
              </div>
            ) : (
              <div className="game-selector__menu">
                <button
                  type="button"
                  className="game-selector__button"
                  disabled={scoresLoading !== null}
                  onClick={() => void openLeaderboard()}
                >
                  {scoresLoading === 'leaderboard'
                    ? 'Chargement…'
                    : 'Highscores'}
                </button>
              </div>
            )}

            {status === 'authenticated' ? (
              <div className="game-selector__menu game-selector__menu--settings">
                <Link
                  className="game-selector__button game-selector__button--settings"
                  href="/settings"
                >
                  Paramètres
                </Link>
              </div>
            ) : null}

            <GameControlsHint />
          </div>

          <div className="game-selector__aside game-selector__aside--live">
            <LiveActivity
              authenticated={status === 'authenticated'}
              currentUserId={session?.user?.id}
              onJoinWaiting={
                status === 'authenticated' ? enterPvpMatch : undefined
              }
            />
          </div>
        </div>
      </div>

      <Modal
        open={leaderboardOpen}
        title="Highscores"
        onClose={() => setLeaderboardOpen(false)}
      >
        {scoresLoading === 'leaderboard' ? (
          <p className="game-selector__modal-loading" role="status">
            Chargement…
          </p>
        ) : (
          <LeaderboardList entries={leaderboard} />
        )}
      </Modal>

      <Modal
        open={resultsOpen}
        title="Mes derniers matchs"
        onClose={() => setResultsOpen(false)}
      >
        {scoresLoading === 'results' ? (
          <p className="game-selector__modal-loading" role="status">
            Chargement…
          </p>
        ) : (
          <ResultsList entries={results} />
        )}
      </Modal>
    </div>
  )
}
