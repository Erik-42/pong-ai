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
/** @deprecated Utiliser les jetons du thème de jeu (`readGameThemeTokens`). */
export const CRT_BARREL_STRENGTH = 0.11
