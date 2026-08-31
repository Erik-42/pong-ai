# Preview Vercel — démo seulement (phase 7)

## Rôle

Un déploiement Vercel peut servir de **vitrine / preview CI**.  
Ce n’est **pas** l’architecture cible du multijoueur.

## Erreur fréquente : `error=Configuration` / `/api/auth/session` 500

NextAuth refuse de démarrer si **`NEXTAUTH_SECRET`** est absent.

Dans le dashboard Vercel → Project → **Settings → Environment Variables** (Production + Preview) :

| Variable | Valeur |
|----------|--------|
| `NEXTAUTH_SECRET` | sortie de `openssl rand -base64 32` |
| `NEXTAUTH_URL` | `https://pong-ai.basillecorp.dev` |
| `DATABASE_URL` | URL Postgres managé (Neon, Supabase, etc.) |

Puis **Redeploy** (Deployments → … → Redeploy).

Sans `DATABASE_URL` : register / leaderboard / `ai/stats` restent en **500** même si auth est OK.

## Limites

- Fonctions serverless : pas d’état live partagé durable entre invocations
- Matchmaking mémoire et `matchStore` **cassés** dès que plusieurs lambdas
- Tick serveur (~60 Hz) inadapté au modèle on-demand
- Realtime critique (PvP) non garanti

## Fonctionnalités raisonnables en démo

- Auth + pages légales (avec les 3 variables ci-dessus)
- Modes IA / démo (parties courtes, risques de cold start)
- Leaderboard / historique (si DB OK)

À éviter de présenter comme « PvP production ».

## Cible production

Voir [`docs/runbook-production.md`](./runbook-production.md) — VPS, 1 process Node, Nginx, Postgres.
