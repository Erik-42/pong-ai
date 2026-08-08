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

/** Phosphore P1 — fond verdâtre léger, encre presque blanche. */
export const CRT_PHOSPHOR_BG = '#0a130c'
export const CRT_PHOSPHOR_INK = '#f2fbe8'
export const CRT_PHOSPHOR_HALO = 'rgba(230, 250, 210, 0.65)'
/** Encre un peu plus blanche pour raquettes / balle / ligne centrale. */
export const CRT_PHOSPHOR_BRIGHT = '#f7fff2'
export const CRT_PHOSPHOR_BRIGHT_HALO = 'rgba(245, 255, 235, 0.72)'
