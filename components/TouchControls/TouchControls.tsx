'use client'

import type { MouseEvent, PointerEvent } from 'react'
import './TouchControls.css'

export type TouchControlsDirection = 'up' | 'down'

type TouchControlsProps = {
  onDirectionChange: (
    direction: TouchControlsDirection,
    pressed: boolean
  ) => void
  disabled?: boolean
}

function ArrowIcon({ direction }: { direction: TouchControlsDirection }) {
  const points =
    direction === 'up' ? '12,5 21,17 3,17' : '12,19 21,7 3,7'
  return (
    <svg
      className="touch-controls__icon"
      viewBox="0 0 24 24"
      width="40"
      height="40"
      aria-hidden="true"
      focusable="false"
    >
      <polygon points={points} />
    </svg>
  )
}

/**
 * Boutons tactiles haut / bas pour contrôler la raquette (mobile).
 */
export default function TouchControls({
  onDirectionChange,
  disabled = false,
}: TouchControlsProps) {
  const bind = (direction: TouchControlsDirection) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (disabled) {
        return
      }
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      e.currentTarget.classList.add('touch-controls__button--pressed')
      onDirectionChange(direction, true)
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault()
      e.currentTarget.classList.remove('touch-controls__button--pressed')
      onDirectionChange(direction, false)
    },
    onPointerCancel: (e: PointerEvent<HTMLButtonElement>) => {
      e.currentTarget.classList.remove('touch-controls__button--pressed')
      onDirectionChange(direction, false)
    },
    onLostPointerCapture: (e: PointerEvent<HTMLButtonElement>) => {
      e.currentTarget.classList.remove('touch-controls__button--pressed')
      onDirectionChange(direction, false)
    },
    onContextMenu: (e: MouseEvent) => {
      e.preventDefault()
    },
  })

  return (
    <div className="touch-controls" role="group" aria-label="Contrôles raquette">
      <button
        type="button"
        className="touch-controls__button touch-controls__button--up"
        aria-label="Monter"
        disabled={disabled}
        {...bind('up')}
      >
        <ArrowIcon direction="up" />
      </button>
      <button
        type="button"
        className="touch-controls__button touch-controls__button--down"
        aria-label="Descendre"
        disabled={disabled}
        {...bind('down')}
      >
        <ArrowIcon direction="down" />
      </button>
    </div>
  )
}
