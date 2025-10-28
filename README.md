# Pong AI

Jeu de Pong contrôlé par des IA pour les challenger. Jouable sur navigateur avec plusieurs modes de jeu.

## Fonctionnalités

- **Joueur vs Joueur** : Deux joueurs humains peuvent s'affronter
- **Joueur vs IA** : Affrontez différentes IA avec différents niveaux de difficulté
- **IA vs IA** : Observez les IA s'affronter entre elles
- **Démo Auto** : Mode démonstration où les IA jouent automatiquement

## Types d'IA disponibles

1. **IA Aléatoire** (FACILE) - Mouvements imprévisibles
2. **IA Poursuivante** (MOYEN) - Suit la balle
3. **IA Prédictive** (DIFFICILE) - Prédit le mouvement de la balle
4. **IA Parfaite** (EXTREME) - Prédiction optimale avec simulation parfaite

## Installation

```bash
npm install
```

## Développement

```bash
npm run dev
```

Ouvrez [http://localhost:3000](http://localhost:3000) dans votre navigateur.

## Déploiement sur Vercel

Le projet est prêt à être déployé sur Vercel :

```bash
vercel
```

Le backend est intégré dans les API routes Next.js et fonctionne en mode serverless.

## Contrôles

- **W/S** : Mouvement de la raquette de gauche
- **↑/↓** : Mouvement de la raquette de droite
- **Espace** : Pause/Reprendre

## Architecture

- **Frontend** : Next.js 14 avec React et TypeScript
- **Backend** : API Routes Next.js (serverless)
- **Styles** : CSS avec architecture BEM
- **IA** : Système modulaire de contrôle d'IA
