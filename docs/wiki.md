# Wiki — Pong AI

Guide contributeur / ops pour **Pong AI** (Pong web humains + IA).

## Démarrer

- **Installation** : `npm install` puis `cp .env.example .env`
- **Postgres local** : `npm run db:setup`
- **Dev** : `npm run dev` (souvent port 3000 ; `npx next dev -p 3001` si pris)
- **Tests** : `npm test` / `npm run test:unit` / `npm run smoke:persistence`

## Jouer

| Mode | Description |
|------|-------------|
| Joueur vs Joueur | Lobby + lien d’invitation (2 navigateurs) |
| Joueur vs IA | Humain vs profil IA |
| IA vs IA | Deux profils IA |
| Démo auto | Match automatique |

Contrôles : **W/S** (gauche), **flèches** (droite), **Espace** pause.

## Architecture

- Next.js App Router + API routes
- Moteur serveur autoritaire (`lib/server/game-engine`)
- Prisma + PostgreSQL
- Realtime : Pusher optionnel + polling HTTP — voir `docs/api-access.md`

## Production

- Domaine : https://pong-ai.basillecorp.dev
- Runbook : [`docs/runbook-production.md`](./runbook-production.md)
- Smoke : [`docs/smoke-prod.md`](./smoke-prod.md)
- Redis (design) : [`docs/redis-store.md`](./redis-store.md)
- Vercel démo : [`docs/vercel-preview.md`](./vercel-preview.md)

## Docs utiles

| Fichier | Contenu |
|---------|---------|
| `docs/runbook-production.md` | Déploiement VPS |
| `docs/api-access.md` | Matrice auth API |
| `docs/smoke-persistence.md` | Smoke DB locale |
| `docs/smoke-prod.md` | Smoke HTTPS prod |
| `docs/redis-store.md` | Store partagé multi-workers |
| `docs/vercel-preview.md` | Limites preview Vercel |
| `spec-app/roadmap-finition.md` | Phases de finition |
