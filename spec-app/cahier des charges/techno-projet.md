# Specifications techniques - Pong AI

## 1. Vue d'ensemble

Ce document definit les choix techniques de reference pour construire `Pong AI`:
- jeu navigateur en temps reel,
- backend de gestion utilisateur et parties,
- persistance des resultats,
- architecture portable entre Vercel (test) et serveur dedie (production).

## 2. Stack technique validee

### Frontend
- `Next.js` (App Router)
- `React`
- `TypeScript`
- Rendu principal du jeu via `canvas`

### Backend
- API routes Next.js (server-side)
- Services metier dans `lib/server/*`
- Moteur de jeu autoritaire cote serveur

### Donnees
- `Prisma ORM`
- `PostgreSQL` managé/externe

### Authentification
- `Auth.js / NextAuth`
- Provider credentials (email + mot de passe hashé)

### Temps reel
- `Pusher` (serveur + client)
- Channels par partie pour diffuser l'etat de match

### Validation et securite
- `zod` pour valider les payloads API
- `bcryptjs` pour hash des mots de passe

## 3. Architecture logique

```text
Browser Client
  -> Next.js UI (menu, auth, jeu, scores)
  -> API Routes (auth, games, stats, leaderboard)
  -> Services serveur (game engine, AI registry, realtime)
  -> PostgreSQL (Prisma)
```

Principe central:
- le serveur calcule l'etat de partie,
- le client envoie des inputs,
- le temps reel diffuse l'etat calcule.

## 4. Modeles de donnees cibles

Entites minimales:
- `User`
- `Game`
- `GameParticipant`
- `LeaderboardEntry`

Enums minimaux:
- `GameMode`: `PLAYER_VS_PLAYER`, `PLAYER_VS_AI`, `AI_VS_AI`, `AI_AUTO`
- `GameStatus`: `WAITING`, `PLAYING`, `FINISHED`
- `AiType`: `RANDOM`, `CHASER`, `PREDICTIVE`, `PERFECT`
- `PlayerSide`: `LEFT`, `RIGHT`

## 5. Contraintes de developpement

- Convention BEM obligatoire pour les classes CSS.
- CSS local dans le dossier du composant.
- Composants UI decouples et reutilisables.
- Nommage des fichiers coherent avec le dossier.
- Logique metier isolee de la couche UI.
- Eviter les APIs proprietaires Vercel non essentielles.

## 6. Strategie de deploiement

### Phase test (validation produit)
- Hebergement Vercel gratuit.
- Objectif: valider les flux fonctionnels rapidement.

### Phase production (cible)
- Hebergement sur serveur dedie (Node.js).
- Domaine cible: `https://pong-ai.basillecorp.dev`.
- Meme base de code avec adaptation minimale.
- Base PostgreSQL externe persistante.
- Variables d'environnement standardisees.

Variables attendues:
- `DATABASE_URL`
- `NEXTAUTH_SECRET`
- `PUSHER_APP_ID`
- `PUSHER_KEY`
- `PUSHER_SECRET`
- `PUSHER_CLUSTER`
- `NEXT_PUBLIC_PUSHER_KEY`
- `NEXT_PUBLIC_PUSHER_CLUSTER`

## 7. Qualite et verification

Checks minimum avant livraison:
- `npm run lint`
- `npm run build`
- tests unitaires moteur/IA
- tests integration auth + games

## 8. Structure cible du repository

```text
pong-ai/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   ├── games/
│   │   └── ai/
│   └── (pages ui)
├── components/
│   └── (ui BEM + css local)
├── lib/
│   ├── realtime/
│   └── server/
│       ├── ai/
│       ├── game-engine/
│       ├── prisma.ts
│       └── auth.ts
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
└── spec-app/
```

## 9. Evolutions prevues

- Matchmaking plus avance (file d'attente, salons prives).
- Classements saisonniers.
- Observateur live pour matchs IA vs IA.
- Monitoring applicatif et metriques de performance.
