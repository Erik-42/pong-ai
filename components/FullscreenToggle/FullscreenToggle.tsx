'use client'

import { useEffect, useState, type RefObject } from 'react'
import './FullscreenToggle.css'

type FullscreenToggleProps = {
  targetRef: RefObject<HTMLElement | null>
  className?: string
}

function getFullscreenElement() {
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null
  }
  return document.fullscreenElement ?? doc.webkitFullscreenElement ?? null
}

async function requestFullscreen(el: HTMLElement) {
  if (el.requestFullscreen) {
    await el.requestFullscreen()
    return
  }
  const webkit = el as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void
  }
  if (webkit.webkitRequestFullscreen) {
    await webkit.webkitRequestFullscreen()
  }
}

async function exitFullscreen() {
  if (document.exitFullscreen) {
    await document.exitFullscreen()
    return
  }
  const doc = document as Document & {
    webkitExitFullscreen?: () => Promise<void> | void
  }
  if (doc.webkitExitFullscreen) {
    await doc.webkitExitFullscreen()
  }
}

/**
 * Bascule le plein écran sur un élément cible (API Fullscreen).
 */
export default function FullscreenToggle({
  targetRef,
  className,
}: FullscreenToggleProps) {
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [supported, setSupported] = useState(true)

  useEffect(() => {
    const can =
      typeof document !== 'undefined' &&
      (Boolean(document.documentElement.requestFullscreen) ||
        Boolean(
          (
            document.documentElement as HTMLElement & {
              webkitRequestFullscreen?: unknown
            }
          ).webkitRequestFullscreen
        ))
    setSupported(can)

    const sync = () => {
      const target = targetRef.current
      setIsFullscreen(Boolean(target && getFullscreenElement() === target))
    }
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('webkitfullscreenchange', sync)
    sync()
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('webkitfullscreenchange', sync)
    }
  }, [targetRef])

  if (!supported) {
    return null
  }

  const toggle = async () => {
    const target = targetRef.current
    if (!target) {
      return
    }
    try {
      if (getFullscreenElement() === target) {
        await exitFullscreen()
      } else {
        await requestFullscreen(target)
      }
    } catch {
      // Navigateur a refusé / API indisponible
    }
  }

  return (
    <button
      type="button"
      className={['fullscreen-toggle', className].filter(Boolean).join(' ')}
      onClick={() => void toggle()}
      aria-pressed={isFullscreen}
      title={isFullscreen ? 'Quitter le plein écran (Échap)' : 'Plein écran'}
    >
      {isFullscreen ? 'Fenêtré' : 'Plein écran'}
    </button>
  )
}
