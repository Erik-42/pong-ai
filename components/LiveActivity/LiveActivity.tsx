'use client'

import { useCallback, useEffect, useState } from 'react'
import './LiveActivity.css'

export type ActivityPlaying = {
  id: string
  modeLabel: string
  leftLabel: string
  rightLabel: string
  scoreLeft: number
  scoreRight: number
}

export type ActivityWaiting = {
  id: string
  hostUsername: string | null
  hostUserId: string | null
  createdAt: string
}

export type ActivityOnline = {
  userId: string
  username: string
}

type LiveActivityProps = {
  authenticated: boolean
  currentUserId?: string | null
  onJoinWaiting?: (gameId: string) => void
}

/**
 * Cadre activité live : parties en cours, en attente, joueurs connectés.
 */
export default function LiveActivity({
  authenticated,
  currentUserId,
  onJoinWaiting,
}: LiveActivityProps) {
  const [playing, setPlaying] = useState<ActivityPlaying[]>([])
  const [waiting, setWaiting] = useState<ActivityWaiting[]>([])
  const [online, setOnline] = useState<ActivityOnline[]>([])
  const [joinBusyId, setJoinBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/activity')
      const data = (await res.json()) as {
        playing?: ActivityPlaying[]
        waiting?: ActivityWaiting[]
        online?: ActivityOnline[]
        error?: string
      }
      if (!res.ok) {
        setError(data.error ?? 'Chargement impossible.')
        return
      }
      setPlaying(data.playing ?? [])
      setWaiting(data.waiting ?? [])
      setOnline(data.online ?? [])
      setError(null)
    } catch {
      setError('Serveur injoignable.')
    }
  }, [])

  const heartbeat = useCallback(async () => {
    if (!authenticated) return
    await fetch('/api/presence', { method: 'POST' }).catch(() => null)
  }, [authenticated])

  useEffect(() => {
    void refresh()
    const poll = window.setInterval(() => void refresh(), 4000)
    return () => window.clearInterval(poll)
  }, [refresh])

  useEffect(() => {
    if (!authenticated) return
    const run = async () => {
      await heartbeat()
      await refresh()
    }
    void run()
    const beat = window.setInterval(() => void run(), 15_000)
    return () => window.clearInterval(beat)
  }, [authenticated, heartbeat, refresh])

  const handleJoin = async (gameId: string) => {
    if (!onJoinWaiting || joinBusyId) return
    setJoinBusyId(gameId)
    setError(null)
    try {
      const res = await fetch(`/api/games/${encodeURIComponent(gameId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'join', side: 'right' }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setError(data.error ?? 'Impossible de rejoindre.')
        return
      }
      onJoinWaiting(gameId)
    } catch {
      setError('Impossible de rejoindre.')
    } finally {
      setJoinBusyId(null)
    }
  }

  return (
    <aside className="live-activity" aria-label="Activité en direct">
      <h2 className="live-activity__title">En direct</h2>

      {error ? <p className="live-activity__error">{error}</p> : null}

      <section className="live-activity__section" aria-labelledby="live-playing">
        <h3 id="live-playing" className="live-activity__heading">
          Parties en cours
        </h3>
        {playing.length === 0 ? (
          <p className="live-activity__empty">Aucune partie en cours.</p>
        ) : (
          <ul className="live-activity__list">
            {playing.map((match) => (
              <li key={match.id} className="live-activity__item">
                <span className="live-activity__badge">{match.modeLabel}</span>
                <span className="live-activity__match">
                  {match.leftLabel}{' '}
                  <span className="live-activity__score">
                    {match.scoreLeft}-{match.scoreRight}
                  </span>{' '}
                  {match.rightLabel}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="live-activity__section" aria-labelledby="live-waiting">
        <h3 id="live-waiting" className="live-activity__heading">
          Parties en attente
        </h3>
        {waiting.length === 0 ? (
          <p className="live-activity__empty">Aucun lobby ouvert.</p>
        ) : (
          <ul className="live-activity__list">
            {waiting.map((lobby) => {
              const isHost = Boolean(
                currentUserId && lobby.hostUserId === currentUserId
              )
              const canJoin =
                authenticated && !isHost && typeof onJoinWaiting === 'function'
              return (
                <li key={lobby.id} className="live-activity__item">
                  <span className="live-activity__match">
                    {lobby.hostUsername ?? 'Hôte'} attend un adversaire
                  </span>
                  {canJoin ? (
                    <button
                      type="button"
                      className="live-activity__join"
                      disabled={joinBusyId === lobby.id}
                      onClick={() => void handleJoin(lobby.id)}
                    >
                      {joinBusyId === lobby.id ? '…' : 'Rejoindre'}
                    </button>
                  ) : isHost ? (
                    <span className="live-activity__hint">Toi</span>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="live-activity__section" aria-labelledby="live-online">
        <h3 id="live-online" className="live-activity__heading">
          Joueurs connectés
        </h3>
        {online.length === 0 ? (
          <p className="live-activity__empty">Personne en ligne.</p>
        ) : (
          <ul className="live-activity__list live-activity__list--online">
            {online.map((user) => (
              <li key={user.userId} className="live-activity__item">
                <span
                  className="live-activity__dot"
                  aria-hidden="true"
                />
                <span className="live-activity__name">{user.username}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  )
}
