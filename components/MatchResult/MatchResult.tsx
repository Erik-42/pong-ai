'use client'

import type { MatchFinishedPayload, PongApiMode } from '@/types/pong-ui'
import './MatchResult.css'

type MatchResultProps = {
  result: MatchFinishedPayload
  onBackToMenu: () => void
  onReplay: () => void
  replayBusy?: boolean
}

const MODE_LABELS: Record<PongApiMode, string> = {
  'player-vs-player': 'Joueur vs Joueur',
  'player-vs-ai': 'Joueur vs IA',
  'ai-vs-ai': 'IA vs IA',
  'ai-auto': 'Démo Auto',
}

function formatDuration(ms: number) {
  const totalSec = Math.max(0, Math.round(ms / 1000))
  const min = Math.floor(totalSec / 60)
  const sec = totalSec % 60
  if (min <= 0) {
    return `${sec}s`
  }
  return `${min}m ${sec.toString().padStart(2, '0')}s`
}

function winnerHeadline(result: MatchFinishedPayload) {
  if (result.winner === 'left') {
    return `${result.leftLabel} gagne`
  }
  if (result.winner === 'right') {
    return `${result.rightLabel} gagne`
  }
  return 'Match nul'
}

function replayLabel(mode: PongApiMode) {
  if (mode === 'player-vs-player') {
    return 'Retour lobby'
  }
  if (mode === 'ai-auto') {
    return 'Nouvelle démo'
  }
  return 'Rejouer'
}

/**
 * Écran post-match : scores, vainqueur, durée et actions de navigation.
 */
export default function MatchResult({
  result,
  onBackToMenu,
  onReplay,
  replayBusy = false,
}: MatchResultProps) {
  return (
    <div className="match-result">
      <div className="match-result__container">
        <p className="match-result__eyebrow">{MODE_LABELS[result.mode]}</p>
        <h1 className="match-result__title">Résultat</h1>
        <p className="match-result__winner">{winnerHeadline(result)}</p>

        <div className="match-result__scoreboard" aria-label="Score final">
          <div className="match-result__side">
            <span className="match-result__side-label">{result.leftLabel}</span>
            <span className="match-result__side-score">{result.scoreLeft}</span>
          </div>
          <span className="match-result__separator">—</span>
          <div className="match-result__side">
            <span className="match-result__side-label">{result.rightLabel}</span>
            <span className="match-result__side-score">{result.scoreRight}</span>
          </div>
        </div>

        <dl className="match-result__meta">
          <div className="match-result__meta-row">
            <dt className="match-result__meta-key">Durée</dt>
            <dd className="match-result__meta-value">
              {formatDuration(result.durationMs)}
            </dd>
          </div>
          {result.gameId ? (
            <div className="match-result__meta-row">
              <dt className="match-result__meta-key">Partie</dt>
              <dd className="match-result__meta-value">
                <code className="match-result__id">{result.gameId.slice(0, 10)}…</code>
              </dd>
            </div>
          ) : null}
        </dl>

        <div className="match-result__actions">
          <button
            type="button"
            className="match-result__button match-result__button--primary"
            onClick={onReplay}
            disabled={replayBusy}
          >
            {replayBusy ? 'Chargement…' : replayLabel(result.mode)}
          </button>
          <button
            type="button"
            className="match-result__button"
            onClick={onBackToMenu}
            disabled={replayBusy}
          >
            Retour au menu
          </button>
        </div>
      </div>
    </div>
  )
}
