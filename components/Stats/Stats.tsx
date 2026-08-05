'use client'

import { useEffect, useId, useState } from 'react'
import './Stats.css'

interface AIStats {
  random: { wins: number; losses: number }
  chaser: { wins: number; losses: number }
  predictive: { wins: number; losses: number }
  perfect: { wins: number; losses: number }
}

/**
 * Panneau repliable des statistiques IA (replié par défaut).
 */
export default function Stats() {
  const [stats, setStats] = useState<AIStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isOpen, setIsOpen] = useState(false)
  const panelId = useId()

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
      <div className="stats stats--collapsed stats--loading">
        <span className="stats__title">Statistiques des IA</span>
      </div>
    )
  }

  if (!stats) {
    return null
  }

  return (
    <div className={`stats${isOpen ? ' stats--open' : ' stats--collapsed'}`}>
      <button
        type="button"
        className="stats__toggle"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className="stats__title">Statistiques des IA</span>
        <span className="stats__chevron" aria-hidden="true">
          {isOpen ? '−' : '+'}
        </span>
      </button>

      {isOpen ? (
        <div id={panelId} className="stats__panel" role="region" aria-label="Détail des statistiques IA">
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
      ) : null}
    </div>
  )
}
