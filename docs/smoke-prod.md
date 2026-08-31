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

**Prod live (6 août 2026)** : DNS `pong-ai.basillecorp.dev` → VPS `51.79.73.228`, Nginx TLS, app PM2 `pong-ai` port **3010**, Postgres Docker `127.0.0.1:5433`.

Smoke auto : `BASE_URL=https://pong-ai.basillecorp.dev npm run smoke:prod` → `SMOKE_PROD_OK`.

PvP : create+join API validé en prod ; vérifier aussi manuellement 2 navigateurs (lobby + lien).

### Redémarrage PM2 (VPS)

```bash
export PATH="$HOME/.local/bin:$PATH"
cd ~/pong-ai
PORT=3010 pm2 restart pong-ai
# ou : PORT=3010 pm2 start npm --name pong-ai -- start && pm2 save
```

Pour activer le démarrage au boot (une fois, avec sudo) :

```bash
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u leonard --hp /home/leonard
pm2 save
```
