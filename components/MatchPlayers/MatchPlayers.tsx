'use client'

import './MatchPlayers.css'

type MatchPlayersProps = {
  leftLabel: string
  rightLabel: string
}

/**
 * Affiche les noms des côtés (humain ou IA) juste au-dessus du cadre de jeu.
 */
export default function MatchPlayers({ leftLabel, rightLabel }: MatchPlayersProps) {
  return (
    <div className="match-players" aria-label="Joueurs du match">
      <span className="match-players__side">{leftLabel}</span>
      <span className="match-players__vs" aria-hidden="true">
        VS
      </span>
      <span className="match-players__side">{rightLabel}</span>
    </div>
  )
}
