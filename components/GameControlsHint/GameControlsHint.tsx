import './GameControlsHint.css'

/**
 * Rappel compact des touches clavier en partie.
 */
export default function GameControlsHint() {
  return (
    <aside className="game-controls-hint" aria-label="Contrôles clavier">
      <p className="game-controls-hint__title">Contrôles</p>
      <ul className="game-controls-hint__list">
        <li className="game-controls-hint__item">
          <span className="game-controls-hint__keys">
            <kbd className="game-controls-hint__key">W</kbd>
            <span className="game-controls-hint__sep" aria-hidden>
              /
            </span>
            <kbd className="game-controls-hint__key">S</kbd>
          </span>
          <span className="game-controls-hint__label">Raquette gauche</span>
        </li>
        <li className="game-controls-hint__item">
          <span className="game-controls-hint__keys">
            <kbd className="game-controls-hint__key">↑</kbd>
            <span className="game-controls-hint__sep" aria-hidden>
              /
            </span>
            <kbd className="game-controls-hint__key">↓</kbd>
          </span>
          <span className="game-controls-hint__label">Raquette droite</span>
        </li>
        <li className="game-controls-hint__item">
          <kbd className="game-controls-hint__key">Espace</kbd>
          <span className="game-controls-hint__label">Pause</span>
        </li>
      </ul>
    </aside>
  )
}
