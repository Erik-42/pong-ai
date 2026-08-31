# Charte graphique — Pong AI

Document de référence pour l’interface et la communication visuelle du projet **Pong AI** (jeu Pong multijoueur / IA dans le navigateur). Il complète `couleurs et polices - themes` et `specs-logo.md`.

---

## 1. Intentions visuelles

La direction artistique reste fidèle au **Pong original** et aux bannières / logo du dépôt :

- contraste fort (noir / blanc),
- graphismes minimalistes,
- lecture immédiate de l’action,
- ambiance **rétro arcade** et, pour les supports marketing, effet **CRT** (scanlines, léger glow).

Objectifs UX :

- interface claire pour jouer vite ;
- séparation nette entre menu, jeu et statistiques ;
- pas d’élément décoratif qui masque score, mode ou état de partie.

---

## 2. Actifs de marque (fichiers du projet)

Ces fichiers sont la **référence visuelle officielle** ; toute évolution UI ou doc promotionnelle doit rester cohérente avec eux.

| Rôle | Chemin (depuis la racine du repo) | Usage typique |
|------|-------------------------------------|----------------|
| **Bannière hero** | `assets/img/hero-banner-pong-ai.png` | README, landing, visuels sociaux ; illustre le ton « PONG AI », le CRT, le score pixel et les trois piliers (multijoueur, IA, navigateur). |
| **Logo principal** | `assets/logo/logo-pong-ai.png` | En-têtes, splash, intégrations UI où le logo est lisible en horizontal. Typo pixel « PONG » blanc, **« AI »** et picto robot en **vert néon terminal**, cadre pixel vert, léger glow. |
| **Favicon / icône** | `assets/logo/logo-pong-ai.ico` | Onglet navigateur, raccourcis, PWA si applicable. |

Règles :

- ne pas déformer le ratio du logo ; préserver une **marge de respiration** autour du bloc ;
- sur fond clair, utiliser une version adaptée (voir thème Retro Light dans `couleurs et polices - themes`) ou un fond bandeau sombre derrière le logo ;
- la bannière hero peut conserver les effets CRT ; **l’aire de jeu en session** reste sobre (noir + blanc, HUD minimal), sauf choix produit explicite d’overlay scanline.

---

## 3. Identité visuelle

### Style global

- minimalisme rétro ;
- géométrie simple (lignes, rectangles, séparateurs) ;
- pas d’effets lourds (flous complexes, ombres portées importantes, dégradés agressifs) dans l’app ; le **glow vert** du logo est réservé au **branding** et à de petits accents UI.

### Composition

- zone de jeu dominante ;
- HUD compact (score, statut de partie, mode actif) ;
- menu lisible avant partie (modes, IA, connexion).

---

## 4. Palette de couleurs

Les thèmes détaillés (tokens, échelles) sont dans **`couleurs et polices - themes`**. Ici : alignement **charte ↔ logo / hero**.

### Thème principal « Retro Classic » (défaut)

- Fond global : `#000000` (identique hero et terrain).
- Texte principal : `#FFFFFF`.
- Lignes terrain / bordures : `#FFFFFF`.
- **Vert néon marque** (aligné logo `logo-pong-ai.png`, partie « AI » et cadre) : **`#A2D149`** — référence pour accents « terminal / IA » : liens actifs, badges, détails HUD secondaires. À utiliser avec parcimonie (max. 2 accents simultanés par écran).
- Accents UI déjà définis dans les thèmes (`#00E5FF`, `#00FF85`) restent valides pour interactions (boutons, focus) ; le **vert `#A2D149`** renforce la **cohérence logo / produit** quand un choix unique d’accent « marque » est souhaité.

### Thème alternatif « Retro Light »

- Inchangé par rapport au fichier thèmes (fond clair, texte foncé) ; le logo pleine couleur sur fond clair peut nécessiter un **fond capsule** `#111` ou déclinaison monochrome selon `specs-logo.md`.

### Couleurs d’état

- Succès, avertissement, erreur, info : identiques au fichier **`couleurs et polices - themes`** (WCAG AA sur les combinaisons prévues).

---

## 5. Typographie

- **Titres / score / emphase rétro** : `Press Start 2P` (cohérent avec le rendu pixel du hero) ; fallback `Inter`, `Arial`, sans-serif.
- **Texte courant** (formulaires, descriptions) : `Inter`, sans-serif ; lisible en petites tailles.
- **Sous-titres type « terminal »** (optionnel, hors canvas) : `VT323` ou monospace système, pour rappeler la ligne CRT sans surcharger.

Règles :

- titres courts, en uppercase quand c’est la convention rétro ;
- taille minimale lisible sur desktop : **14px** pour le corps ;
- espacement généreux entre entrées de menu pour faciliter le clic.

---

## 6. Composants et règles UI

### Boutons

- forme rectangulaire simple ;
- bordure visible (1 à 2 px), comme le CTA « JOUER MAINTENANT » du hero ;
- état hover : inversion ou changement d’accent ;
- état disabled : contraste réduit + curseur interdit.

### Cartes et panneaux

- fond uni, bordure nette ;
- radius faible (**4px** max) pour rester rétro ;
- padding constant (8 / 12 / 16 selon la taille).

### Canvas de jeu

- ratio **4:3** (référence **800×600**) ;
- ligne centrale pointillée ;
- raquettes et balle monochromes (blanc sur fond noir en thème principal).

---

## 7. Convention frontend (projet)

- **BEM** obligatoire pour les classes CSS.
- CSS local au dossier du composant concerné.
- Composants indépendants et réutilisables.
- Nommage cohérent entre dossier, composant et fichier CSS.

---

## 8. Tokens CSS de référence (à aligner progressivement sur le code)

Les valeurs ci-dessous intègrent le **vert logo** ; à synchroniser avec `app/globals.css` / feuilles de composants lors des itérations UI.

```css
:root {
  --color-bg: #000000;
  --color-surface: #0d0d0d;
  --color-text-main: #ffffff;
  --color-text-muted: #bfbfbf;
  --color-line: #ffffff;
  /* Accent « marque » (logo AI, cadre hero) */
  --color-brand-neon: #a2d149;
  /* Accents interaction (thème existant) */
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

---

## 9. Accessibilité minimale

- contraste texte / fond ≥ WCAG AA ;
- focus clavier visible sur tous les éléments interactifs ;
- zone cliquable ≥ **40×40 px** pour les boutons principaux.

---

## 10. Liens entre documents

| Document | Rôle |
|----------|------|
| `spec-app/charte graphique/couleurs et polices - themes` | Palettes complètes, deux thèmes, exemple `:root`. |
| `spec-app/charte graphique/specs-logo.md` | Règles détaillées logo (versions, clear space). |
| `assets/img/hero-banner-pong-ai.png` | Référence narrative et visuelle marketing. |
| `assets/logo/logo-pong-ai.png` / `.ico` | Référence marque compacte et favicon. |
