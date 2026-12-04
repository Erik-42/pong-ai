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

/** Polling quand Pusher est absent / déconnecté. */
const POLL_FAST_MS = process.env.NODE_ENV === 'development' ? 100 : 50
/** Secours même avec Pusher (évite gel si les events ratent). */
const POLL_BACKUP_MS = process.env.NODE_ENV === 'development' ? 200 : 120

function uiSignature(match: MatchRuntimeState) {
  return [
    match.status,
    match.score.left,
    match.score.right,
    match.winner ?? '',
    match.left.userId ?? '',
    match.right.userId ?? '',
    match.left.username ?? '',
    match.right.username ?? '',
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
  const pusherLiveRef = useRef(false)

  useEffect(() => {
    if (!gameId) {
      liveRef.current = null
      setMatch(null)
      setLoadError(null)
      lastUiSig.current = ''
      pusherLiveRef.current = false
      return
    }

    let cancelled = false
    let pollingStopped = false
    let pollTimeoutId: number | null = null
    let consecutiveFailures = 0
    let consecutiveMisses = 0
    let inFlight = false

    const commitMatch = (next: MatchRuntimeState) => {
      const prev = liveRef.current
      // Ignorer un snapshot physiquement en retard (anti-recul balle Vercel).
      const prevTicks = prev?.simTicks ?? 0
      const nextTicks = next.simTicks ?? 0
      if (prev && nextTicks < prevTicks) {
        return
      }
      // Ignorer un snapshot plus vieux.
      if (prev && nextTicks === prevTicks && next.updatedAt < prev.updatedAt) {
        return
      }
      // Input-only : updatedAt avance sans bouger la balle — ne pas
      // écraser un snapshot plus riche (évite de casser l’extrapolation).
      if (
        prev &&
        next.updatedAt >= prev.updatedAt &&
        next.ball.x === prev.ball.x &&
        next.ball.y === prev.ball.y &&
        next.ball.vx === prev.ball.vx &&
        next.ball.vy === prev.ball.vy &&
        next.score.left === prev.score.left &&
        next.score.right === prev.score.right
      ) {
        // Garder la balle / updatedAt d’affichage ; fusionner seulement les raquettes.
        liveRef.current = {
          ...prev,
          paddles: next.paddles,
          inputs: next.inputs,
          left: next.left,
          right: next.right,
          status: next.status,
          prepReady: next.prepReady,
          startsAt: next.startsAt,
          countdownRemainingMs: next.countdownRemainingMs,
        }
      } else {
        liveRef.current = next
      }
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
        window.clearInterval(pollTimeoutId)
        pollTimeoutId = null
      }
    }

    const fetchMatch = async () => {
      if (pollingStopped || cancelled || inFlight) {
        return
      }
      inFlight = true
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
          consecutiveMisses = 0
          commitMatch(data.liveMatch)
        } else {
          consecutiveMisses += 1
          // En `next dev`, HMR peut renvoyer un snapshot vide un instant —
          // ne pas spammer l’UI / casser le flux pour un miss isolé.
          if (consecutiveMisses >= 8) {
            setLoadError(
              'Partie live introuvable. Redémarre le serveur de dev ou crée une nouvelle partie.'
            )
          }
        }
      } catch {
        consecutiveFailures += 1
        if (!cancelled && consecutiveFailures >= 5) {
          setLoadError(
            'Impossible de synchroniser la partie (réseau ou serveur indisponible).'
          )
        }
      } finally {
        inFlight = false
      }
    }

    const schedulePoll = () => {
      if (cancelled || pollingStopped) {
        return
      }
      stopPolling()
      const gap = pusherLiveRef.current ? POLL_BACKUP_MS : POLL_FAST_MS
      // Intervalle fixe : ne pas attendre la fin du fetch (évite les gaps
      // quand un GET lent étire le cycle).
      pollTimeoutId = window.setInterval(() => {
        void fetchMatch()
      }, gap)
    }

    const startPolling = () => {
      if (cancelled || pollingStopped) {
        return
      }
      if (!pusherLiveRef.current) {
        setTransport('polling')
      }
      schedulePoll()
    }

    void fetchMatch()
    startPolling()

    const channelName = matchChannelName(gameId)
    const client = getPusherClient()
    let unbindConnection: (() => void) | null = null
    let channel: ReturnType<NonNullable<typeof client>['subscribe']> | null =
      null
    let pusherHandler: ((payload: StateUpdatePayload) => void) | null = null

    if (client) {
      channel = client.subscribe(channelName)
      pusherHandler = (payload: StateUpdatePayload) => {
        applyPayload(payload)
        pusherLiveRef.current = true
        setTransport('pusher')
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
          pusherLiveRef.current = true
          setTransport('pusher')
          void fetchMatch()
          return
        }
        if (
          states.current === 'disconnected' ||
          states.current === 'unavailable' ||
          states.current === 'failed'
        ) {
          pusherLiveRef.current = false
          setTransport('polling')
        }
      }

      client.connection.bind('state_change', onConnectionState)
      unbindConnection = () => {
        client.connection.unbind('state_change', onConnectionState)
      }

      if (client.connection.state === 'connected') {
        pusherLiveRef.current = true
        setTransport('pusher')
      }
    } else {
      setTransport('polling')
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
