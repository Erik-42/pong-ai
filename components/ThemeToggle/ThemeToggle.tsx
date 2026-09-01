'use client'

import { useEffect, useState } from 'react'
import './ThemeToggle.css'

export type AppTheme = 'classic' | 'light'

function readTheme(): AppTheme {
  if (typeof window === 'undefined') {
    return 'classic'
  }
  return window.localStorage.getItem('pong-ai-theme') === 'light'
    ? 'light'
    : 'classic'
}

function applyTheme(theme: AppTheme) {
  const root = document.documentElement
  if (theme === 'light') {
    root.setAttribute('data-theme', 'light')
  } else {
    root.removeAttribute('data-theme')
  }
  window.localStorage.setItem('pong-ai-theme', theme)
}

/**
 * Bascule Retro Classic / Retro Light (charte graphique).
 */
export default function ThemeToggle() {
  const [theme, setTheme] = useState<AppTheme>('classic')

  useEffect(() => {
    const current = readTheme()
    setTheme(current)
    applyTheme(current)
  }, [])

  const toggle = () => {
    const next: AppTheme = theme === 'classic' ? 'light' : 'classic'
    setTheme(next)
    applyTheme(next)
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      aria-pressed={theme === 'light'}
      title="Changer de thème"
    >
      {theme === 'classic' ? 'Thème clair' : 'Thème sombre'}
    </button>
  )
}
