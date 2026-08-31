# Couleurs et polices — Thèmes Pong AI

Référence **tokens** (couleurs + typo) pour le code et les maquettes. Elle est alignée sur :

- la **charte** : `spec-app/charte graphique/charte-graphique.md` ;
- les actifs : `assets/img/hero-banner-pong-ai.png`, `assets/logo/logo-pong-ai.png`, `assets/logo/logo-pong-ai.ico`.

**Lecture rapide** : fond noir + texte blanc comme le terrain et le hero ; **vert néon `#A2D149`** = couleur « AI / terminal » du **logo** (texte « AI », cadre, picto) ; cyan et vert vif = **interactions** UI dans l’app.

---

## Thème 1 — Retro Classic (défaut)

Aligné sur le **hero** (noir, blanc, score pixel, CRT) et le **logo** (blanc + vert néon sur noir).

| Token | Valeur | Rôle |
|-------|--------|------|
| `--color-bg` | `#000000` | Fond global, identique hero / canvas. |
| `--color-surface` | `#0D0D0D` | Panneaux, cartes, zones secondaires. |
| `--color-text-main` | `#FFFFFF` | Texte principal, raquettes / balle (terrain). |
| `--color-text-muted` | `#BFBFBF` | Sous-textes, légendes, métadonnées. |
| `--color-line` | `#FFFFFF` | Bordures, filets, séparateurs, filet central jeu. |
| **`--color-brand-neon`** | **`#A2D149`** | **Marque / IA** : même famille que le logo (`AI`, cadre). Badges mode IA, liens « marque », soulignements discrets. **Ne pas** en abuser sur le canvas en cours de partie. |
| `--color-accent` | `#00E5FF` | Actions primaires, focus clavier, états actifs « froids ». |
| `--color-accent-2` | `#00FF85` | Accents secondaires (succès léger, surbrillance alternative). |

**Usage produit**

- **Match** : fond `--color-bg`, éléments de jeu blancs ; pas de vert néon sur la balle sauf choix UX explicite.
- **HUD / menu** : texte `--color-text-main` ; interactions `--color-accent` ; mentions **IA / temps réel / badge marque** : `--color-brand-neon`.
- **Marketing** (README, landing) : reprendre les contrastes du **hero** ; effets CRT / scanlines **hors** zone de jeu si possible.

---

## Thème 2 — Retro Light

Alternative **environnement lumineux** ; le logo couleur sur blanc peut manquer de contraste — prévoir bandeau `--color-bg` du thème 1 derrière le logo, ou version monochrome (voir `specs-logo.md`).

| Token | Valeur | Rôle |
|-------|--------|------|
| `--color-bg` | `#F5F5F5` | Fond global. |
| `--color-surface` | `#FFFFFF` | Surfaces surélevées. |
| `--color-text-main` | `#111111` | Texte principal. |
| `--color-text-muted` | `#444444` | Texte secondaire. |
| `--color-line` | `#111111` | Bordures / filets. |
| `--color-brand-neon` | `#5A8F24` | Déclinaison **plus sombre** du vert logo pour rester lisible sur fond clair (équivalent perceptif du `#A2D149` sur noir). Ajuster au besoin vers `#4F7F1F` si contraste AA insuffisant sur `#F5F5F5`. |
| `--color-accent` | `#0066FF` | Actions primaires. |
| `--color-accent-2` | `#008F5A` | Accent secondaire. |

Même hiérarchie visuelle que le thème 1 (une couleur d’accent « chaude » max. par écran en plus du texte principal).

---

## Couleurs d’état (communes aux deux thèmes)

| Token | Valeur |
|-------|--------|
| `--color-success` | `#22C55E` |
| `--color-warning` | `#F59E0B` |
| `--color-error` | `#EF4444` |
| `--color-info` | `#38BDF8` |

À utiliser pour feedback serveur (erreur API, succès inscription, etc.), pas pour remplacer `--color-brand-neon` sur la dimension « IA ».

---

## Typographie

### Titres, score, emphase rétro (hero + logo texte « PONG »)

- **Préféré** : `Press Start 2P` (Google Fonts) — pixel, cohérent bannière et jeu.
- **Fallback** : `Inter`, `Arial`, sans-serif.

### Texte courant (formulaires, paragraphes, menu)

- **Préféré** : `Inter`.
- **Fallback** : `Arial`, sans-serif.

### Option « terminal / CRT » (sous-titres, labels techniques, hors canvas)

- **Préféré** : `VT323` (Google Fonts), taille souvent +2 px par rapport au corps `Inter` pour équivalence lisible.
- **Fallback** : `ui-monospace`, `Courier New`, monospace.

### Échelle recommandée

- Titre principal : 28px à 36px (`Press Start 2P` : vérifier la lisibilité, parfois 24px suffit).
- Sous-titre / titre de section : 16px à 20px.
- Texte bouton : 14px à 16px.
- Texte secondaire : 12px à 14px.
- **Minimum** corps sur desktop : **14px** (`Inter`).

Charger les polices web dans `app/layout.tsx` (ou équivalent) : `Press Start 2P` + `Inter` + `VT323` si l’option terminal est utilisée.

---

## Règles d’usage

- **Par écran** : au plus **deux** couleurs d’accent parmi `brand-neon`, `accent`, `accent-2` (hors états succès / erreur).
- **`--color-brand-neon`** : identité **logo / IA** ; pas pour remplacer `--color-error` ou `--color-success`.
- Contrastes : viser **WCAG AA** pour tout texte sur fond (combinations critiques : vert sur gris clair, cyan sur blanc).
- Le **hero** peut être plus « décoratif » ; l’**app de jeu** reste sobre (voir *actifs de marque* dans `charte-graphique.md`).

---

## Exemple de variables CSS (`:root`, thème Retro Classic)

À recopier ou à importer progressivement dans `app/globals.css` et les feuilles BEM des composants.

```css
:root {
  /* Surfaces */
  --color-bg: #000000;
  --color-surface: #0d0d0d;
  /* Texte */
  --color-text-main: #ffffff;
  --color-text-muted: #bfbfbf;
  --color-line: #ffffff;
  /* Marque = logo « AI », cadre néon (assets/logo/logo-pong-ai.png) */
  --color-brand-neon: #a2d149;
  /* Interactions UI */
  --color-accent: #00e5ff;
  --color-accent-2: #00ff85;
  /* États */
  --color-success: #22c55e;
  --color-warning: #f59e0b;
  --color-error: #ef4444;
  --color-info: #38bdf8;
  /* Typo */
  --font-title: "Press Start 2P", "Inter", Arial, sans-serif;
  --font-body: "Inter", Arial, sans-serif;
  --font-terminal: "VT323", ui-monospace, "Courier New", monospace;
  /* Forme */
  --radius-sm: 4px;
}
```

**Thème Retro Light** : dupliquer le bloc avec les valeurs du tableau « Thème 2 » (y compris `--color-brand-neon` assombri) derrière un sélecteur `data-theme="light"` ou classe `.theme-retro-light` sur `<html>` ou `<body>`.

---

## Liens utiles

| Fichier | Contenu |
|---------|---------|
| `charte-graphique.md` | Intentions, actifs, composants, accessibilité. |
| `specs-logo.md` | Versions logo, clear space. |
| `assets/img/hero-banner-pong-ai.png` | Référence marketing / tonalité CRT. |
