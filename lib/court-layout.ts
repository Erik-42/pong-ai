/**
 * Marges terrain pour rester dans la zone visible du tube CRT (mask bombé).
 * Utilisées à la fois au rendu et dans la physique serveur.
 */
export const COURT_PAD_X = 48
/** Limite haut/bas de la balle = bord intérieur du CRT. */
export const COURT_WALL_Y = 18
/** Clamp Y des raquettes : proches du haut/bas sans toucher le tube. */
export const COURT_PAD_Y = 32
export const COURT_SCORE_TOP = 48
export const COURT_LINE_GAP = 52
/** Intensité de la compression verticale aux bords (raquettes / coins TV). */
export const CRT_BARREL_STRENGTH = 0.11

/** Phosphore P1 — fond verdâtre léger, éléments de jeu presque blancs. */
export const CRT_PHOSPHOR_BG = '#0a130c'
export const CRT_PHOSPHOR_INK = '#fafef6'
export const CRT_PHOSPHOR_HALO = 'rgba(250, 255, 245, 0.7)'
/** Encre très claire pour raquettes / balle / ligne / scores. */
export const CRT_PHOSPHOR_BRIGHT = '#fcfffa'
export const CRT_PHOSPHOR_BRIGHT_HALO = 'rgba(255, 255, 255, 0.78)'
