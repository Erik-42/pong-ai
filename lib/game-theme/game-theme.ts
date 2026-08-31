/**
 * Thème visuel de l’écran de jeu (tube CRT, phosphore, canvas).
 * Chaque thème = une classe racine (ex. `.theme_original`) avec des variables `--game-*`.
 */

export type GameThemeId = 'theme_original'

/** Classe CSS racine du thème actuel par défaut. */
export const GAME_THEME_ORIGINAL_CLASS = 'theme_original'

export const GAME_THEME_ORIGINAL_ID: GameThemeId = 'theme_original'

/** Jetons lus depuis les variables CSS (canvas + overlays). */
export type GameThemeTokens = {
  id: GameThemeId
  phosphorBg: string
  phosphorInk: string
  phosphorBright: string
  phosphorBrightHalo: string
  barrelStrength: number
  countdownColor: string
  overlayWaiting: string
  overlayCountdown: string
  overlayPause: string
  loadingBg: string
  loadingInk: string
}

const CSS_VAR = {
  id: '--game-theme-id',
  phosphorBg: '--game-phosphor-bg',
  phosphorInk: '--game-phosphor-ink',
  phosphorBright: '--game-phosphor-bright',
  phosphorBrightHalo: '--game-phosphor-bright-halo',
  barrelStrength: '--game-barrel-strength',
  countdownColor: '--game-countdown-color',
  overlayWaiting: '--game-overlay-waiting',
  overlayCountdown: '--game-overlay-countdown',
  overlayPause: '--game-overlay-pause',
  loadingBg: '--game-loading-bg',
  loadingInk: '--game-loading-ink',
} as const

/** Valeurs par défaut alignées sur `game-theme.css` → `.theme_original`. */
export const GAME_THEME_ORIGINAL_DEFAULTS: GameThemeTokens = {
  id: GAME_THEME_ORIGINAL_ID,
  phosphorBg: '#040c07',
  phosphorInk: '#ffffff',
  phosphorBright: '#ffffff',
  phosphorBrightHalo: 'rgba(255, 255, 255, 1)',
  barrelStrength: 0.11,
  countdownColor: '#a2d149',
  overlayWaiting: 'rgba(0, 0, 0, 0.35)',
  overlayCountdown: 'rgba(0, 0, 0, 0.45)',
  overlayPause: 'rgba(0, 0, 0, 0.5)',
  loadingBg: '#000000',
  loadingInk: '#888888',
}

function readVar(styles: CSSStyleDeclaration, name: string, fallback: string): string {
  const value = styles.getPropertyValue(name).trim()
  return value || fallback
}

/** Lit les jetons du thème depuis un nœud racine (`.theme_original`, etc.). */
export function readGameThemeTokens(
  root: Element | null | undefined
): GameThemeTokens {
  const defaults = GAME_THEME_ORIGINAL_DEFAULTS
  if (!root || typeof window === 'undefined') {
    return defaults
  }

  const styles = getComputedStyle(root)
  const idRaw = readVar(styles, CSS_VAR.id, defaults.id)
  const barrelRaw = readVar(
    styles,
    CSS_VAR.barrelStrength,
    String(defaults.barrelStrength)
  )
  const barrelStrength = Number.parseFloat(barrelRaw)

  return {
    id: (idRaw === 'theme_original' ? 'theme_original' : defaults.id) as GameThemeId,
    phosphorBg: readVar(styles, CSS_VAR.phosphorBg, defaults.phosphorBg),
    phosphorInk: readVar(styles, CSS_VAR.phosphorInk, defaults.phosphorInk),
    phosphorBright: readVar(styles, CSS_VAR.phosphorBright, defaults.phosphorBright),
    phosphorBrightHalo: readVar(
      styles,
      CSS_VAR.phosphorBrightHalo,
      defaults.phosphorBrightHalo
    ),
    barrelStrength: Number.isFinite(barrelStrength)
      ? barrelStrength
      : defaults.barrelStrength,
    countdownColor: readVar(styles, CSS_VAR.countdownColor, defaults.countdownColor),
    overlayWaiting: readVar(styles, CSS_VAR.overlayWaiting, defaults.overlayWaiting),
    overlayCountdown: readVar(
      styles,
      CSS_VAR.overlayCountdown,
      defaults.overlayCountdown
    ),
    overlayPause: readVar(styles, CSS_VAR.overlayPause, defaults.overlayPause),
    loadingBg: readVar(styles, CSS_VAR.loadingBg, defaults.loadingBg),
    loadingInk: readVar(styles, CSS_VAR.loadingInk, defaults.loadingInk),
  }
}
