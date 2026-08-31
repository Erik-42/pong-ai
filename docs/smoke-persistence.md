# Smoke persistance (phase 4)

## Prérequis

- PostgreSQL up : `npm run db:setup` (ou conteneur déjà healthy)
- App : `npx next dev -p 3001` (ou `BASE_URL` adapté)
- `.env` avec `DATABASE_URL` + `NEXTAUTH_*`

## Commande

```bash
npm run smoke:persistence
# ou
BASE_URL=http://localhost:3001 npm run smoke:persistence
```

## Ce qui est vérifié

1. Register + login (2 users)
2. Création PvIA + démo auto, attente `finished`, `PUT finish`
3. Seed Prisma IAvIA pour `/api/ai/stats`
4. `GET /api/results`, `/api/leaderboard`, `/api/ai/stats`
5. Relecture Prisma (survie des scores hors mémoire Node)

Validation manuelle complémentaire : redémarrer `next` puis recharger leaderboard / historique — les totaux ne doivent pas régresser.
