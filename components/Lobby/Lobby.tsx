'use client'

import { useCallback, useEffect, useState } from 'react'
import SidePicker, { type PlaySide } from '@/components/SidePicker/SidePicker'
import './Lobby.css'

export type LobbyEntry = {
  id: string
  hostUsername: string | null
  hostUserId: string | null
  createdAt: string
  sharePath: string
}

type LobbyProps = {
  currentUserId?: string | null
  onBack: () => void
  onEnterMatch: (gameId: string) => void
}

function formatCreatedAt(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return '—'
  }
}

/**
 * Lobby PvP : créer une partie, lister les lobbies ouverts, rejoindre par ID / lien.
 */
export default function Lobby({
  currentUserId,
  onBack,
  onEnterMatch,
}: LobbyProps) {
  const [lobbies, setLobbies] = useState<LobbyEntry[]>([])
  const [joinId, setJoinId] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [createdShareUrl, setCreatedShareUrl] = useState<string | null>(null)
  const [queueState, setQueueState] = useState<
    'idle' | 'queued' | 'matched'
  >('idle')
  const [queueHint, setQueueHint] = useState<string | null>(null)
  const [creatorSide, setCreatorSide] = useState<PlaySide>('left')

  const fetchLobbies = useCallback(async () => {
    try {
      const res = await fetch('/api/games?openLobbies=1')
      const data = (await res.json()) as {
        lobbies?: LobbyEntry[]
        error?: string
      }
      if (!res.ok) {
        setError(data.error ?? 'Impossible de charger les lobbies.')
        return
      }
      setLobbies(data.lobbies ?? [])
      setError(null)
    } catch {
      setError('Impossible de joindre le serveur.')
    }
  }, [])

  useEffect(() => {
    void fetchLobbies()
    const id = window.setInterval(() => void fetchLobbies(), 4000)
    return () => window.clearInterval(id)
  }, [fetchLobbies])

  const buildShareUrl = (gameId: string) => {
    const path = `/?gameId=${encodeURIComponent(gameId)}`
    if (typeof window === 'undefined') {
      return path
    }
    return `${window.location.origin}${path}`
  }

  const copyShareLink = async (gameId: string) => {
    const url = buildShareUrl(gameId)
    try {
      await navigator.clipboard.writeText(url)
      setCopiedId(gameId)
      window.setTimeout(() => setCopiedId(null), 2000)
    } catch {
      setError('Copie impossible — sélectionne le lien manuellement.')
      setCreatedShareUrl(url)
    }
  }

  const handleCreate = async () => {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'player-vs-player',
          player1AI: 'player',
          player2AI: 'player',
          creatorSide,
        }),
      })
      const data = (await res.json()) as {
        game?: { id: string }
        error?: string
      }
      if (!res.ok || !data.game?.id) {
        setError(data.error ?? 'Impossible de créer la partie.')
        return
      }
      const url = buildShareUrl(data.game.id)
      setCreatedShareUrl(url)
      await copyShareLink(data.game.id)
      onEnterMatch(data.game.id)
    } catch {
      setError('Impossible de créer la partie.')
    } finally {
      setBusy(false)
    }
  }

  const handleJoin = async (gameId: string) => {
    const id = gameId.trim()
    if (!id) {
      setError('Indique un ID de partie.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/games/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'join' }),
      })
      const data = (await res.json()) as { error?: string; match?: unknown }
      if (!res.ok) {
        setError(data.error ?? `Impossible de rejoindre (${res.status}).`)
        void fetchLobbies()
        return
      }
      onEnterMatch(id)
    } catch {
      setError('Impossible de rejoindre la partie.')
    } finally {
      setBusy(false)
    }
  }

  const pollMatchmaking = useCallback(async () => {
    try {
      const res = await fetch('/api/matchmaking')
      const data = (await res.json()) as {
        matchmaking?: {
          state: string
          gameId?: string
          position?: number
          waitingMs?: number
        }
        error?: string
      }
      if (!res.ok) {
        return
      }
      const mm = data.matchmaking
      if (!mm) {
        return
      }
      if (mm.state === 'matched' && mm.gameId) {
        setQueueState('matched')
        setQueueHint('Adversaire trouvé !')
        await fetch('/api/matchmaking', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'ack' }),
        })
        onEnterMatch(mm.gameId)
        return
      }
      if (mm.state === 'queued') {
        setQueueState('queued')
        setQueueHint(
          `En file… position ${mm.position ?? '?'}${
            typeof mm.waitingMs === 'number'
              ? ` · ${Math.floor(mm.waitingMs / 1000)}s`
              : ''
          }`
        )
      }
    } catch {
      /* ignore poll errors */
    }
  }, [onEnterMatch])

  useEffect(() => {
    if (queueState !== 'queued') {
      return
    }
    const id = window.setInterval(() => void pollMatchmaking(), 1200)
    return () => window.clearInterval(id)
  }, [queueState, pollMatchmaking])

  const handleQueueJoin = async () => {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/matchmaking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'join' }),
      })
      const data = (await res.json()) as {
        matchmaking?: { state: string; gameId?: string; position?: number }
        error?: string
      }
      if (!res.ok) {
        setError(data.error ?? 'Matchmaking indisponible.')
        return
      }
      const mm = data.matchmaking
      if (mm?.state === 'matched' && mm.gameId) {
        await fetch('/api/matchmaking', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'ack' }),
        })
        onEnterMatch(mm.gameId)
        return
      }
      setQueueState('queued')
      setQueueHint(
        `En file… position ${mm?.position ?? 1}`
      )
    } catch {
      setError('Impossible de rejoindre la file.')
    } finally {
      setBusy(false)
    }
  }

  const handleQueueLeave = async () => {
    setBusy(true)
    try {
      await fetch('/api/matchmaking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'leave' }),
      })
      setQueueState('idle')
      setQueueHint(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="lobby">
      <div className="lobby__container">
        <h1 className="lobby__title">Lobby PvP</h1>
        <p className="lobby__hint">
          Matchmaking rapide, créer une partie et partager le lien, ou rejoindre
          un lobby ouvert.
        </p>

        {error ? <div className="lobby__error">{error}</div> : null}
        {queueHint ? (
          <p className="lobby__queue-status" role="status">
            {queueHint}
          </p>
        ) : null}

        {createdShareUrl ? (
          <div className="lobby__share">
            <p className="lobby__share-label">Lien à partager</p>
            <code className="lobby__share-url">{createdShareUrl}</code>
          </div>
        ) : null}

        <SidePicker
          value={creatorSide}
          disabled={busy || queueState === 'queued'}
          name="lobby-side"
          onChange={setCreatorSide}
        />

        <div className="lobby__actions">
          <button
            type="button"
            className="lobby__button lobby__button--accent"
            disabled={busy || queueState === 'queued'}
            onClick={() => void handleQueueJoin()}
          >
            Matchmaking rapide
          </button>
          {queueState === 'queued' ? (
            <button
              type="button"
              className="lobby__button"
              disabled={busy}
              onClick={() => void handleQueueLeave()}
            >
              Quitter la file
            </button>
          ) : null}
          <button
            type="button"
            className="lobby__button lobby__button--primary"
            disabled={busy || queueState === 'queued'}
            onClick={() => void handleCreate()}
          >
            Créer une partie
          </button>
          <button
            type="button"
            className="lobby__button"
            disabled={busy}
            onClick={() => void fetchLobbies()}
          >
            Actualiser
          </button>
          <button type="button" className="lobby__button" onClick={onBack}>
            Retour au menu
          </button>
        </div>

        <div className="lobby__join-by-id">
          <label className="lobby__label" htmlFor="lobby-join-id">
            Rejoindre par ID
          </label>
          <div className="lobby__join-row">
            <input
              id="lobby-join-id"
              className="lobby__input"
              value={joinId}
              onChange={(e) => setJoinId(e.target.value)}
              placeholder="ID de la partie"
              autoComplete="off"
              disabled={busy}
            />
            <button
              type="button"
              className="lobby__button lobby__button--primary"
              disabled={busy || !joinId.trim()}
              onClick={() => void handleJoin(joinId)}
            >
              Rejoindre
            </button>
          </div>
        </div>

        <div className="lobby__list">
          <h2 className="lobby__subtitle">Parties en attente</h2>
          {lobbies.length === 0 ? (
            <p className="lobby__empty">Aucune partie ouverte pour le moment.</p>
          ) : (
            <ul className="lobby__items">
              {lobbies.map((lobby) => {
                const isOwn = Boolean(
                  currentUserId && lobby.hostUserId === currentUserId
                )
                return (
                  <li key={lobby.id} className="lobby__item">
                    <div className="lobby__item-info">
                      <span className="lobby__item-host">
                        {lobby.hostUsername ?? 'Hôte inconnu'}
                        {isOwn ? ' (toi)' : ''}
                      </span>
                      <span className="lobby__item-meta">
                        {formatCreatedAt(lobby.createdAt)} ·{' '}
                        <code className="lobby__item-id">{lobby.id.slice(0, 8)}…</code>
                      </span>
                    </div>
                    <div className="lobby__item-actions">
                      <button
                        type="button"
                        className="lobby__button lobby__button--small"
                        onClick={() => void copyShareLink(lobby.id)}
                      >
                        {copiedId === lobby.id ? 'Copié' : 'Copier lien'}
                      </button>
                      {isOwn ? (
                        <button
                          type="button"
                          className="lobby__button lobby__button--small lobby__button--primary"
                          disabled={busy}
                          onClick={() => onEnterMatch(lobby.id)}
                        >
                          Reprendre
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="lobby__button lobby__button--small lobby__button--primary"
                          disabled={busy}
                          onClick={() => void handleJoin(lobby.id)}
                        >
                          Rejoindre
                        </button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
