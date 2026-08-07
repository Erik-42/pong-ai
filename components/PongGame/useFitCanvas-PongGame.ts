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
 * Dimensionne le canvas (4:3) pour qu’il tienne entièrement dans le board
 * et sous le bas du viewport visible.
 */
export function useFitCanvas(
  rootRef: RefObject<HTMLElement | null>,
  boardRef: RefObject<HTMLElement | null>,
  canvasRef: RefObject<HTMLCanvasElement | null>
) {
  useEffect(() => {
    const root = rootRef.current
    const board = boardRef.current
    const canvas = canvasRef.current
    if (!board || !canvas) {
      return
    }

    const fit = () => {
      const rect = board.getBoundingClientRect()
      const playfield = canvas.parentElement
      const chromeH = playfield
        ? Array.from(playfield.children).reduce((sum, el) => {
            if (el === canvas) return sum
            const style = window.getComputedStyle(el)
            const margin =
              (parseFloat(style.marginTop) || 0) +
              (parseFloat(style.marginBottom) || 0)
            return sum + (el as HTMLElement).offsetHeight + margin
          }, 0)
        : 0
      const fromBoard = Math.max(0, rect.height - chromeH)
      const fromViewport = Math.max(
        0,
        viewportBottom() - rect.top - EDGE_PAD - chromeH
      )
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
      canvas.style.width = `${Math.max(1, Math.floor(LOGICAL_WIDTH * scale))}px`
      canvas.style.height = `${Math.max(1, Math.floor(LOGICAL_HEIGHT * scale))}px`
    }

    const observer = new ResizeObserver(fit)
    observer.observe(board)
    if (root) observer.observe(root)
    window.addEventListener('resize', fit)
    document.addEventListener('fullscreenchange', fit)
    window.visualViewport?.addEventListener('resize', fit)
    window.visualViewport?.addEventListener('scroll', fit)
    requestAnimationFrame(fit)
    const t1 = window.setTimeout(fit, 50)
    const t2 = window.setTimeout(fit, 300)

    return () => {
      observer.disconnect()
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.removeEventListener('resize', fit)
      document.removeEventListener('fullscreenchange', fit)
      window.visualViewport?.removeEventListener('resize', fit)
      window.visualViewport?.removeEventListener('scroll', fit)
    }
  }, [rootRef, boardRef, canvasRef])
}
