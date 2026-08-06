'use client'

import '@/components/ScoreList/ScoreList.css'

export type LeaderboardEntry = {
  user: { username: string }
  points: number
}

type LeaderboardListProps = {
  entries: LeaderboardEntry[]
  emptyMessage?: string
}

/**
 * Liste des highscores (contenu de modale).
 */
export default function LeaderboardList({
  entries,
  emptyMessage = 'Aucun score pour le moment.',
}: LeaderboardListProps) {
  if (entries.length === 0) {
    return <p className="score-list__empty">{emptyMessage}</p>
  }

  return (
    <ol className="score-list">
      {entries.map((entry, index) => (
        <li
          key={`${entry.user.username}-${entry.points}-${index}`}
          className="score-list__item"
        >
          <span className="score-list__rank">{index + 1}.</span>
          <span className="score-list__name">{entry.user.username}</span>
          <span className="score-list__value">{entry.points} pts</span>
        </li>
      ))}
    </ol>
  )
}
