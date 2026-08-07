'use client'

import { useEffect, type RefObject } from 'react'

const LOGICAL_WIDTH = 800
const LOGICAL_HEIGHT = 600
const EDGE_PAD = 4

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

/**
 * Dimensionne le canvas (4:3) pour qu’il tienne dans le board,
 * et aligne la barre des joueurs sur la largeur du canvas.
 */
export function useFitCanvas(
  rootRef: RefObject<HTMLElement | null>,
  boardRef: RefObject<HTMLElement | null>,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  playersRef?: RefObject<HTMLElement | null>
) {
  useEffect(() => {
    const root = rootRef.current
    const board = boardRef.current
    const canvas = canvasRef.current
    if (!board || !canvas) {
      return
    }

    let raf = 0
    let applying = false

    const fit = () => {
      if (applying) {
        return
      }

      const rect = board.getBoundingClientRect()
      const fromBoard = Math.max(0, rect.height)
      const fromViewport = Math.max(0, viewportBottom() - rect.top - EDGE_PAD)
      const availH = Math.max(1, Math.min(fromBoard || fromViewport, fromViewport))
      const availW = Math.max(
        1,
        Math.min(
          rect.width || viewportWidth(),
          viewportWidth() - EDGE_PAD * 2,
          root?.getBoundingClientRect().width ?? viewportWidth()
        ) - EDGE_PAD
      )

      const scale = Math.min(availW / LOGICAL_WIDTH, availH / LOGICAL_HEIGHT, 1)
      const nextW = Math.max(1, Math.floor(LOGICAL_WIDTH * scale))
      const nextH = Math.max(1, Math.floor(LOGICAL_HEIGHT * scale))
      const nextWpx = `${nextW}px`
      const nextHpx = `${nextH}px`

      if (canvas.style.width === nextWpx && canvas.style.height === nextHpx) {
        const players = playersRef?.current
        if (players && players.style.width !== nextWpx) {
          players.style.width = nextWpx
        }
        return
      }

      applying = true
      canvas.style.width = nextWpx
      canvas.style.height = nextHpx
      const players = playersRef?.current
      if (players) {
        players.style.width = nextWpx
        players.style.maxWidth = '100%'
      }
      // Laisse le layout se stabiliser avant d’accepter un nouveau fit
      // (évite la boucle ResizeObserver → shrink).
      requestAnimationFrame(() => {
        applying = false
      })
    }

    const scheduleFit = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(fit)
    }

    const observer = new ResizeObserver(scheduleFit)
    observer.observe(board)
    if (root) observer.observe(root)
    window.addEventListener('resize', scheduleFit)
    document.addEventListener('fullscreenchange', scheduleFit)
    window.visualViewport?.addEventListener('resize', scheduleFit)
    window.visualViewport?.addEventListener('scroll', scheduleFit)
    scheduleFit()
    const t1 = window.setTimeout(scheduleFit, 50)
    const t2 = window.setTimeout(scheduleFit, 300)

    return () => {
      observer.disconnect()
      cancelAnimationFrame(raf)
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.removeEventListener('resize', scheduleFit)
      document.removeEventListener('fullscreenchange', scheduleFit)
      window.visualViewport?.removeEventListener('resize', scheduleFit)
      window.visualViewport?.removeEventListener('scroll', scheduleFit)
    }
  }, [rootRef, boardRef, canvasRef, playersRef])
}
