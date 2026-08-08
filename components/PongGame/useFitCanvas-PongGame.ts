'use client'

import { useEffect, type RefObject } from 'react'
import { COURT_PAD_X } from '@/lib/court-layout'

const LOGICAL_WIDTH = 800
const LOGICAL_HEIGHT = 600
const EDGE_PAD = 2

function viewportBottom(): number {
  const vv = window.visualViewport
  if (vv) {
    return vv.offsetTop + vv.height
  }
  return window.innerHeight
}

function viewportWidth(): number {
  return window.visualViewport?.width ?? window.innerWidth
}

/** Largeur des noms = zone utile CRT (pas le rectangle canvas complet). */
function playersWidthPx(frameW: number) {
  const inner = (LOGICAL_WIDTH - 2 * COURT_PAD_X) / LOGICAL_WIDTH
  return `${Math.max(1, Math.floor(frameW * inner))}px`
}

/**
 * Dimensionne le cadre CRT / canvas en 4:3 dans l’espace restant sous la barre joueurs.
 * Ne s’appuie PAS sur la hauteur du board (sinon boucle ResizeObserver → disparition).
 * `layoutEpoch` : forcer un recalcul (ex. apparition des contrôles tactiles).
 */
export function useFitCanvas(
  rootRef: RefObject<HTMLElement | null>,
  boardRef: RefObject<HTMLElement | null>,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  playersRef?: RefObject<HTMLElement | null>,
  layoutEpoch?: number | boolean | string | null
) {
  useEffect(() => {
    const root = rootRef.current
    const board = boardRef.current
    const canvas = canvasRef.current
    if (!board || !canvas) {
      return
    }

    let raf = 0
    let lastW = 0
    let lastH = 0
    let lastWinW = 0
    let lastWinH = 0

    const syncPlayers = (frameW: number) => {
      const players = playersRef?.current
      if (!players) {
        return
      }
      const w = playersWidthPx(frameW)
      if (players.style.width !== w) {
        players.style.width = w
      }
      players.style.maxWidth = '100%'
    }

    const applySize = (nextW: number, nextH: number) => {
      const nextWpx = `${nextW}px`
      const nextHpx = `${nextH}px`
      const frame = canvas.closest('.crt-frame') as HTMLElement | null

      if (lastW === nextW && lastH === nextH) {
        syncPlayers(nextW)
        return
      }

      lastW = nextW
      lastH = nextH
      canvas.style.width = nextWpx
      canvas.style.height = nextHpx
      if (frame) {
        frame.style.width = nextWpx
        frame.style.height = nextHpx
      }
      syncPlayers(nextW)
    }

    const fit = () => {
      const winW = viewportWidth()
      const winH = window.innerHeight
      const boardRect = board.getBoundingClientRect()
      const rootW = root?.clientWidth ?? winW

      // Largeur : conteneur, pas le contenu canvas.
      const availW = Math.max(
        1,
        Math.min(boardRect.width || rootW, rootW, winW) - EDGE_PAD
      )
      // Hauteur : espace viewport sous le haut du board — borné par le bas du board
      // (laisse la place aux contrôles tactiles sous le CRT).
      const boardBottom = boardRect.bottom > boardRect.top
        ? boardRect.bottom
        : viewportBottom()
      const availH = Math.max(
        1,
        Math.min(viewportBottom(), boardBottom) - boardRect.top - EDGE_PAD
      )

      const scale = Math.min(availW / LOGICAL_WIDTH, availH / LOGICAL_HEIGHT, 1)
      let nextW = Math.max(1, Math.floor(LOGICAL_WIDTH * scale))
      let nextH = Math.max(1, Math.floor(LOGICAL_HEIGHT * scale))

      // Ne réduire que si la fenêtre a vraiment rétréci (pas un feedback layout).
      const winShrunk = winW < lastWinW - 2 || winH < lastWinH - 2
      if (lastW > 0 && nextW < lastW && !winShrunk) {
        nextW = lastW
        nextH = lastH
      }

      lastWinW = winW
      lastWinH = winH
      applySize(nextW, nextH)
    }

    const scheduleFit = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(fit)
    }

    // Pas de ResizeObserver sur le board : il se redéclenche quand on change le canvas.
    window.addEventListener('resize', scheduleFit)
    document.addEventListener('fullscreenchange', scheduleFit)
    window.visualViewport?.addEventListener('resize', scheduleFit)
    window.visualViewport?.addEventListener('scroll', scheduleFit)

    scheduleFit()
    const t1 = window.setTimeout(scheduleFit, 50)
    const t2 = window.setTimeout(scheduleFit, 250)

    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.removeEventListener('resize', scheduleFit)
      document.removeEventListener('fullscreenchange', scheduleFit)
      window.visualViewport?.removeEventListener('resize', scheduleFit)
      window.visualViewport?.removeEventListener('scroll', scheduleFit)
    }
  }, [rootRef, boardRef, canvasRef, playersRef, layoutEpoch])
}
