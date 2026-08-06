'use client'

import './SidePicker.css'

export type PlaySide = 'left' | 'right'

type SidePickerProps = {
  value: PlaySide
  disabled?: boolean
  name?: string
  onChange: (side: PlaySide) => void
}

/**
 * Choix raquette gauche / droite pour le créateur de partie.
 */
export default function SidePicker({
  value,
  disabled = false,
  name = 'play-side',
  onChange,
}: SidePickerProps) {
  return (
    <fieldset className="side-picker" disabled={disabled}>
      <legend className="side-picker__legend">Ton côté</legend>
      <div className="side-picker__options" role="radiogroup" aria-label="Côté de jeu">
        <label className="side-picker__option">
          <input
            className="side-picker__input"
            type="radio"
            name={name}
            value="left"
            checked={value === 'left'}
            disabled={disabled}
            onChange={() => onChange('left')}
          />
          <span className="side-picker__card">
            <span className="side-picker__title">Gauche</span>
            <span className="side-picker__hint">W / Z / S</span>
          </span>
        </label>
        <label className="side-picker__option">
          <input
            className="side-picker__input"
            type="radio"
            name={name}
            value="right"
            checked={value === 'right'}
            disabled={disabled}
            onChange={() => onChange('right')}
          />
          <span className="side-picker__card">
            <span className="side-picker__title">Droite</span>
            <span className="side-picker__hint">↑ / ↓</span>
          </span>
        </label>
      </div>
    </fieldset>
  )
}
