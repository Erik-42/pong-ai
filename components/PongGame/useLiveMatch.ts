'use client'

import { useEffect, useState } from 'react'
import type { MatchRuntimeState } from '@/lib/server/game-engine/types'
import { getPusherClient } from '@/lib/realtime/pusher-client'
import {
  MATCH_STATE_EVENT,
  matchChannelName,
} from '@/lib/realtime/match-channel'

type StateUpdatePayload = {
  match?: MatchRuntimeState
  finished?: boolean
}

const POLL_INTERVAL_MS = 120

/**
 * Synchronise l’état du match avec le serveur.
 * Pusher si dispo + snapshot HTTP initial ; polling ~120 ms en filet
 * (Pusher absent ou déconnecté).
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
    let pollingStopped = false
    let pollIntervalId: number | null = null
    let consecutiveFailures = 0

    const applyPayload = (payload: StateUpdatePayload) => {
      if (cancelled || !payload.match) {
        return
      }
      consecutiveFailures = 0
      setMatch(payload.match)
      setLoadError(null)
    }

    const stopPolling = () => {
      if (pollIntervalId !== null) {
        window.clearInterval(pollIntervalId)
        pollIntervalId = null
      }
    }

    const startPolling = () => {
      if (cancelled || pollingStopped || pollIntervalId !== null) {
        return
      }
      setTransport('polling')
      pollIntervalId = window.setInterval(() => void fetchMatch(), POLL_INTERVAL_MS)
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
        consecutiveFailures = 0
        if (data.liveMatch) {
          setMatch(data.liveMatch)
          setLoadError(null)
        } else {
          setLoadError(
            'Partie live introuvable. Redémarre le serveur de dev ou crée une nouvelle partie.'
          )
        }
      } catch {
        consecutiveFailures += 1
        if (!cancelled && consecutiveFailures >= 3) {
          setLoadError(
            'Impossible de synchroniser la partie (réseau ou serveur indisponible).'
          )
        }
      }
    }

    const channelName = matchChannelName(gameId)
    const client = getPusherClient()
    let unbindConnection: (() => void) | null = null
    let channel: ReturnType<NonNullable<typeof client>['subscribe']> | null =
      null
    let pusherHandler: ((payload: StateUpdatePayload) => void) | null = null

    // Snapshot HTTP immédiat (obligatoire même avec Pusher).
    void fetchMatch()

    if (client) {
      setTransport('pusher')
      channel = client.subscribe(channelName)
      pusherHandler = (payload: StateUpdatePayload) => {
        applyPayload(payload)
        setTransport('pusher')
        // Pusher OK : on peut relâcher le polling agressif.
        stopPolling()
      }
      channel.bind(MATCH_STATE_EVENT, pusherHandler)

      const onConnectionState = (states: {
        previous: string
        current: string
      }) => {
        if (cancelled) {
          return
        }
        if (states.current === 'connected') {
          setTransport('pusher')
          stopPolling()
          void fetchMatch()
          return
        }
        // disconnected / unavailable / failed → filet polling
        if (
          states.current === 'disconnected' ||
          states.current === 'unavailable' ||
          states.current === 'failed'
        ) {
          startPolling()
        }
      }

      client.connection.bind('state_change', onConnectionState)
      unbindConnection = () => {
        client.connection.unbind('state_change', onConnectionState)
      }

      // Si déjà connecté, on reste en Pusher ; sinon filet polling tout de suite.
      if (client.connection.state !== 'connected') {
        startPolling()
      }
    } else {
      setTransport('polling')
      startPolling()
    }

    return () => {
      cancelled = true
      pollingStopped = true
      stopPolling()
      unbindConnection?.()
      if (client && channel && pusherHandler) {
        channel.unbind(MATCH_STATE_EVENT, pusherHandler)
        client.unsubscribe(channelName)
      }
    }
  }, [gameId])

  return { match, transport, loadError }
}
