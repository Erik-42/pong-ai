Pour une application d'écriture de romans, la charte graphique ne doit pas seulement être "jolie", elle doit surtout **réduire la fatigue visuelle** et **favoriser la concentration** (le "deep work"). Un écrivain peut passer 4 à 6 heures d'affilée devant son écran.

## 1. Intentions visuelles

La direction artistique doit rester fidele au Pong original:
- contraste fort,
- graphismes minimalistes,
- lecture immediate de l'action,
- ambiance retro arcade.

Objectif UX:
- une interface claire pour jouer vite,
- une separation nette entre menu, jeu et statistiques,
- zero element decoratif qui masque les informations importantes.

## 2. Identite visuelle

### Style global
- Minimalisme retro.
- Geometrie simple (lignes, rectangles, separateurs).
- Pas d'effets lourds (flous complexes, ombres importantes, gradients agressifs).

### Composition
- Zone de jeu dominante.
- HUD compact (score, statut de partie, mode actif).
- Menu lisible avant partie (modes, IA, connexion).

## 3. Palette de couleurs

### Theme principal "Retro Classic" (defaut)
- Fond global: `#000000`
- Fond surface secondaire: `#0D0D0D`
- Texte principal: `#FFFFFF`
- Texte secondaire: `#BFBFBF`
- Ligne terrain / bordures: `#FFFFFF`
- Accent interactif: `#00E5FF`
- Accent secondaire: `#00FF85`

### Theme alternatif "Retro Light"
- Fond global: `#F5F5F5`
- Fond surface secondaire: `#FFFFFF`
- Texte principal: `#111111`
- Texte secondaire: `#444444`
- Ligne terrain / bordures: `#111111`
- Accent interactif: `#0066FF`
- Accent secondaire: `#008F5A`

### Couleurs etats
- Succes: `#22C55E`
- Avertissement: `#F59E0B`
- Erreur: `#EF4444`
- Info: `#38BDF8`

## 4. Typographie

- Police UI principale: `Press Start 2P` (titres et score).
- Police UI fallback: `Inter`, `Arial`, sans-serif.
- Police de texte courant (forms, paragraphes): `Inter`, sans-serif.

Regles:
- Titres courts, en uppercase.
- Taille minimale lisible sur desktop: 14px.
- Espacement genereux entre labels de menu pour un clic facile.

## 5. Composants et regles UI

### Boutons
- Forme rectangulaire simple.
- Bordure visible (1 a 2 px).
- Etat hover: inversion ou changement accent.
- Etat disabled: reduction contraste + curseur interdit.

### Cartes et panneaux
- Fond uni, bordure nette.
- Radius faible (`4px` max) pour rester retro.
- Padding constant (8/12/16 selon taille).

### Canvas de jeu
- Ratio 4:3 (reference 800x600).
- Ligne centrale pointillee.
- Raquettes et balle monochromes (blanc sur fond noir en theme principal).

## 6. Convention frontend

- BEM obligatoire pour les classes CSS.
- CSS local au dossier du composant.
- Composants independants et reutilisables.
- Nommage coherent entre dossier, composant et fichier CSS.

## 7. Tokens CSS de reference

```css
:root {
  --color-bg: #000000;
  --color-surface: #0d0d0d;
  --color-text-main: #ffffff;
  --color-text-muted: #bfbfbf;
  --color-line: #ffffff;
  --color-accent: #00e5ff;
  --color-accent-2: #00ff85;
  --color-success: #22c55e;
  --color-warning: #f59e0b;
  --color-error: #ef4444;
  --font-title: "Press Start 2P", "Inter", Arial, sans-serif;
  --font-body: "Inter", Arial, sans-serif;
  --radius-sm: 4px;
}
```

## 8. Accessibilite minimale

- Contraste texte/fond >= WCAG AA.
- Focus clavier visible sur tous les elements interactifs.
- Taille de zone cliquable >= 40x40 px pour les boutons principaux.
