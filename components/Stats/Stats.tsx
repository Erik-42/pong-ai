'use client'

import { useEffect, useState } from 'react'
import './Stats.css'

interface AIStats {
  random: { wins: number; losses: number }
  chaser: { wins: number; losses: number }
  predictive: { wins: number; losses: number }
  perfect: { wins: number; losses: number }
}

/**
 * Panneau des statistiques IA (toujours déployé).
 */
export default function Stats() {
  const [stats, setStats] = useState<AIStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    void fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/ai/stats')
      const data = await response.json()
      setStats(data.stats)
    } catch (error) {
      console.error('Error fetching stats:', error)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="stats stats--loading">
        <h2 className="stats__title">Statistiques IA</h2>
      </div>
    )
  }

  if (!stats) {
    return null
  }

  return (
    <div className="stats stats--open">
      <h2 className="stats__title">Statistiques IA</h2>
      <div className="stats__panel" role="region" aria-label="Détail des statistiques IA">
        <div className="stats__grid">
          {Object.entries(stats).map(([ai, data]) => (
            <div key={ai} className="stats__item">
              <h3 className="stats__name">
                {ai.charAt(0).toUpperCase() + ai.slice(1)}
              </h3>
              <div className="stats__data">
                <div className="stats__victories">Victoires: {data.wins}</div>
                <div className="stats__defeats">Défaites: {data.losses}</div>
                <div className="stats__ratio">
                  Ratio:{' '}
                  {data.wins + data.losses > 0
                    ? ((data.wins / (data.wins + data.losses)) * 100).toFixed(1)
                    : 0}
                  %
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
