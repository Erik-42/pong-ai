# Preview Vercel — démo seulement (phase 7)

## Rôle

Un déploiement Vercel peut servir de **vitrine / preview CI**.  
Ce n’est **pas** l’architecture cible du multijoueur.

## Limites

- Fonctions serverless : pas d’état live partagé durable entre invocations
- Matchmaking mémoire et `matchStore` **cassés** dès que plusieurs lambdas
- Tick serveur (~60 Hz) inadapté au modèle on-demand
- Realtime critique (PvP) non garanti

## Si tu déploies quand même une démo

Variables minimales :

- `DATABASE_URL` (Postgres managé)
- `NEXTAUTH_URL` = URL Vercel
- `NEXTAUTH_SECRET`
- Pusher optionnel

Fonctionnalités raisonnables en démo :

- Auth + pages légales
- Modes IA / démo (parties courtes, risques de cold start)
- Leaderboard / historique (si DB OK)

À éviter de présenter comme « PvP production ».

## Cible production

Voir [`docs/runbook-production.md`](./runbook-production.md) — VPS, 1 process Node, Nginx, Postgres.
