'use client'

import '@/components/ScoreList/ScoreList.css'

export type ResultEntry = {
  id: string
  mode: string
  scoreLeft: number
  scoreRight: number
}

type ResultsListProps = {
  entries: ResultEntry[]
  emptyMessage?: string
}

/**
 * Liste des derniers matchs (contenu de modale).
 */
export default function ResultsList({
  entries,
  emptyMessage = 'Aucun match enregistré.',
}: ResultsListProps) {
  if (entries.length === 0) {
    return <p className="score-list__empty">{emptyMessage}</p>
  }

  return (
    <ul className="score-list score-list--plain">
      {entries.map((result) => (
        <li key={result.id} className="score-list__item">
          <span className="score-list__name">{result.mode}</span>
          <span className="score-list__value">
            {result.scoreLeft} - {result.scoreRight}
          </span>
        </li>
      ))}
    </ul>
  )
}
