'use client'

import { useEffect, useRef, useState } from 'react'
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

/** Intervalle de base ; le prochain poll part après la fin du précédent (anti-file). */
const POLL_INTERVAL_MS = 40
const POLL_INTERVAL_SLOW_MS = 80

function uiSignature(match: MatchRuntimeState) {
  return [
    match.status,
    match.score.left,
    match.score.right,
    match.winner ?? '',
    match.left.userId ?? '',
    match.right.userId ?? '',
    match.startsAt ?? '',
    match.prepReady ? '1' : '0',
  ].join('|')
}

/**
 * Synchronise l’état du match avec le serveur.
 * Le ref `liveRef` est mis à jour à chaque snapshot (pour le canvas).
 * React state ne change que pour l’UI (status / score / erreur).
 */
export function useLiveMatch(gameId: string | null) {
  const liveRef = useRef<MatchRuntimeState | null>(null)
  const [match, setMatch] = useState<MatchRuntimeState | null>(null)
  const [transport, setTransport] = useState<'pusher' | 'polling'>('polling')
  const [loadError, setLoadError] = useState<string | null>(null)
  const lastUiSig = useRef<string>('')

  useEffect(() => {
    if (!gameId) {
      liveRef.current = null
      setMatch(null)
      setLoadError(null)
      lastUiSig.current = ''
      return
    }

    let cancelled = false
    let pollingStopped = false
    let pollTimeoutId: number | null = null
    let consecutiveFailures = 0
    let inFlight = false
    let lastFetchMs = POLL_INTERVAL_MS

    const commitMatch = (next: MatchRuntimeState) => {
      liveRef.current = next
      const sig = uiSignature(next)
      if (sig !== lastUiSig.current) {
        lastUiSig.current = sig
        setMatch(next)
      }
      setLoadError(null)
    }

    const applyPayload = (payload: StateUpdatePayload) => {
      if (cancelled || !payload.match) {
        return
      }
      consecutiveFailures = 0
      commitMatch(payload.match)
    }

    const stopPolling = () => {
      if (pollTimeoutId !== null) {
        window.clearTimeout(pollTimeoutId)
        pollTimeoutId = null
      }
    }

    const fetchMatch = async () => {
      if (pollingStopped || cancelled || inFlight) {
        return
      }
      inFlight = true
      const t0 = performance.now()
      try {
        const res = await fetch(`/api/games/${gameId}`, {
          cache: 'no-store',
        })
        if (res.status === 404) {
          pollingStopped = true
          stopPolling()
          if (!cancelled) {
            liveRef.current = null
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
          commitMatch(data.liveMatch)
        } else {
          setLoadError(
            'Partie live introuvable. Redémarre le serveur de dev ou crée une nouvelle partie.'
          )
        }
      } catch {
        consecutiveFailures += 1
        if (!cancelled && consecutiveFailures >= 5) {
          setLoadError(
            'Impossible de synchroniser la partie (réseau ou serveur indisponible).'
          )
        }
      } finally {
        lastFetchMs = performance.now() - t0
        inFlight = false
      }
    }

    const schedulePoll = () => {
      if (cancelled || pollingStopped) {
        return
      }
      stopPolling()
      const gap = lastFetchMs > 60 ? POLL_INTERVAL_SLOW_MS : POLL_INTERVAL_MS
      pollTimeoutId = window.setTimeout(() => {
        void (async () => {
          await fetchMatch()
          schedulePoll()
        })()
      }, gap)
    }

    const startPolling = () => {
      if (cancelled || pollingStopped) {
        return
      }
      setTransport('polling')
      schedulePoll()
    }

    void fetchMatch()

    const channelName = matchChannelName(gameId)
    const client = getPusherClient()
    let unbindConnection: (() => void) | null = null
    let channel: ReturnType<NonNullable<typeof client>['subscribe']> | null =
      null
    let pusherHandler: ((payload: StateUpdatePayload) => void) | null = null

    if (client) {
      setTransport('pusher')
      channel = client.subscribe(channelName)
      pusherHandler = (payload: StateUpdatePayload) => {
        applyPayload(payload)
        setTransport('pusher')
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

  return { match, liveRef, transport, loadError }
}
