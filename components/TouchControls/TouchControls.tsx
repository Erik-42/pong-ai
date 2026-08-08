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
      onDirectionChange(direction, true)
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault()
      onDirectionChange(direction, false)
    },
    onPointerCancel: () => {
      onDirectionChange(direction, false)
    },
    onLostPointerCapture: () => {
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
        <span className="touch-controls__arrow" aria-hidden="true">
          ▲
        </span>
      </button>
      <button
        type="button"
        className="touch-controls__button touch-controls__button--down"
        aria-label="Descendre"
        disabled={disabled}
        {...bind('down')}
      >
        <span className="touch-controls__arrow" aria-hidden="true">
          ▼
        </span>
      </button>
    </div>
  )
}
