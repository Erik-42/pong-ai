'use client'

import { useEffect, useState } from 'react'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'
import { getPusherClient } from '@/lib/realtime/pusher-client'

type StateUpdatePayload = {
  match?: MatchRuntimeState
  finished?: boolean
}

/**
 * Synchronise l’état du match avec le serveur (Pusher si dispo, sinon polling).
 */
export function useLiveMatch(gameId: string | null) {
  const [match, setMatch] = useState<MatchRuntimeState | null>(null)
  const [transport, setTransport] = useState<'pusher' | 'polling'>('polling')
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    if (!gameId) {
      setMatch(null)
      setLoadError(null)
      return
    }

    let cancelled = false

    const applyPayload = (payload: StateUpdatePayload) => {
      if (cancelled || !payload.match) {
        return
      }
      setMatch(payload.match)
      setLoadError(null)
    }

    let pollIntervalId: number | null = null
    let pollingStopped = false

    const stopPolling = () => {
      if (pollIntervalId !== null) {
        window.clearInterval(pollIntervalId)
        pollIntervalId = null
      }
    }

    const fetchMatch = async () => {
      if (pollingStopped || cancelled) {
        return
      }
      try {
        const res = await fetch(`/api/games/${gameId}`)
        if (res.status === 404) {
          pollingStopped = true
          stopPolling()
          if (!cancelled) {
            setMatch(null)
            setLoadError(
              'Partie introuvable (supprimée ou expirée). Reviens au menu ou relance la démo.'
            )
          }
          return
        }
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`)
        }
        const data = (await res.json()) as {
          liveMatch?: MatchRuntimeState | null
        }
        if (cancelled) {
          return
        }
        if (data.liveMatch) {
          setMatch(data.liveMatch)
          setLoadError(null)
        } else {
          setLoadError(
            'Partie live introuvable. Redémarre le serveur de dev ou crée une nouvelle partie.'
          )
        }
      } catch {
        if (!cancelled) {
          setLoadError('Impossible de joindre le serveur.')
        }
      }
    }

    const client = getPusherClient()
    if (client) {
      setTransport('pusher')
      const channel = client.subscribe(`match-${gameId}`)
      const handler = (payload: StateUpdatePayload) => applyPayload(payload)
      return () => {
        cancelled = true
        channel.unbind('state:update', handler)
        client.unsubscribe(`match-${gameId}`)
      }
    }

    setTransport('polling')
    void (async () => {
      await fetchMatch()
      if (cancelled || pollingStopped) {
        return
      }
      pollIntervalId = window.setInterval(() => void fetchMatch(), 120)
    })()
    return () => {
      cancelled = true
      pollingStopped = true
      stopPolling()
    }
  }, [gameId])

  return { match, transport, loadError }
}
