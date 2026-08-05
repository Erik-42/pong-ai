# Smoke production (phase 6)

## Prérequis

- App joignable en HTTPS (ou `BASE_URL` local type `http://127.0.0.1:3010`)
- Postgres + migrations appliquées
- `.env` prod : `DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`

## Commande

```bash
BASE_URL=https://pong-ai.basillecorp.dev npm run smoke:prod
```

## Couverture auto

| Étape | Attendu |
|-------|---------|
| `GET /` | 200 |
| Register | 201 / 409 |
| Login + session | user id |
| Create PvIA | 201 |
| Finish | OK |
| `/api/results` | 200 + liste |
| `/api/leaderboard` | 200 |
| `/api/ai/stats` | 200 |

## Manuel

- **PvP 2 navigateurs** : créer un lobby, ouvrir le lien d’invitation dans un second navigateur / profil, jouer jusqu’au score max.
- Vérifier historique + leaderboard après la partie.

## État connu

Si le domaine pointe encore vers **Vercel** sans `DATABASE_URL` valide, register / leaderboard renvoient **500** — basculer vers le VPS (voir `docs/runbook-production.md`) ou configurer Postgres + env sur l’hôte actuel.
