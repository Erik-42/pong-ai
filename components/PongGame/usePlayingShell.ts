'use client'

import { useEffect } from 'react'

/**
 * Ajoute une classe sur body pendant une partie pour masquer le footer
 * et forcer le shell plein écran.
 */
export function usePlayingShell(active: boolean) {
  useEffect(() => {
    if (!active) {
      return
    }
    document.body.classList.add('app-shell--playing')
    return () => {
      document.body.classList.remove('app-shell--playing')
    }
  }, [active])
}
