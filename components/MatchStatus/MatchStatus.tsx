'use client'

import './MatchStatus.css'

export type MatchStatusKind =
  | 'loading'
  | 'waiting'
  | 'error'
  | 'disconnected'

type MatchStatusProps = {
  kind: MatchStatusKind
  message?: string | null
  gameId?: string | null
  shareCopied?: boolean
  onCopyLink?: () => void
  onBack?: () => void
  onRetry?: () => void
}

const TITLES: Record<MatchStatusKind, string> = {
  loading: 'Chargement',
  waiting: 'En attente',
  error: 'Erreur',
  disconnected: 'Déconnecté',
}

/**
 * Panneau d’état pendant un match (chargement, attente, erreur, déconnexion).
 */
export default function MatchStatus({
  kind,
  message,
  gameId,
  shareCopied = false,
  onCopyLink,
  onBack,
  onRetry,
}: MatchStatusProps) {
  return (
    <div className={`match-status match-status--${kind}`} role="status">
      <h2 className="match-status__title">{TITLES[kind]}</h2>
      {message ? <p className="match-status__message">{message}</p> : null}
      {kind === 'waiting' && gameId ? (
        <p className="match-status__meta">
          ID partie : <code className="match-status__id">{gameId}</code>
        </p>
      ) : null}
      <div className="match-status__actions">
        {kind === 'waiting' && onCopyLink ? (
          <button
            type="button"
            className="match-status__button match-status__button--primary"
            onClick={onCopyLink}
          >
            {shareCopied ? 'Lien copié' : 'Copier le lien'}
          </button>
        ) : null}
        {onRetry && (kind === 'error' || kind === 'disconnected') ? (
          <button
            type="button"
            className="match-status__button match-status__button--primary"
            onClick={onRetry}
          >
            Réessayer
          </button>
        ) : null}
        {onBack ? (
          <button type="button" className="match-status__button" onClick={onBack}>
            Retour au menu
          </button>
        ) : null}
      </div>
    </div>
  )
}
