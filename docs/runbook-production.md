# Runbook production — Pong AI

Domaine cible : **https://pong-ai.basillecorp.dev**  
Stack : Next.js (`next start`) + PostgreSQL + Nginx (TLS) + PM2 ou systemd.

> **Important** : un seul process Node en MVP (état match en mémoire). Ne pas scaler horizontalement sans Redis (phase 7).

---

## 1. Prérequis VPS

- Node.js **20 LTS** (ou 22)
- PostgreSQL **16** (local Docker, service système, ou instance managée)
- Nginx + Certbot (Let’s Encrypt)
- Accès SSH + pare-feu : **22**, **80**, **443** ouverts ; **ne pas** exposer le port Node publiquement

Répertoire suggéré : `$HOME/pong-ai` ou `/opt/pong-ai` (selon le VPS).

Accès SSH, IP, port et utilisateur : **uniquement** dans `scripts/deploy.env`
(local, gitignoré) ou secrets GitHub Actions — **jamais** commités dans le dépôt.

App : PM2 `pong-ai` sur le port Node configuré (souvent `3010`) · Postgres en local/Docker  
Nginx : vhost du domaine · DNS A → IP du VPS (pas Vercel)  
Smoke : `BASE_URL=https://pong-ai.basillecorp.dev npm run smoke:prod` → `SMOKE_PROD_OK`

---

## 2. Variables d’environnement

Copier `deploy/env.production.example` vers `/opt/pong-ai/.env` et remplir :

| Variable | Obligatoire | Rôle |
|----------|-------------|------|
| `DATABASE_URL` | Oui | PostgreSQL Prisma |
| `NEXTAUTH_URL` | Oui | `https://pong-ai.basillecorp.dev` |
| `NEXTAUTH_SECRET` | Oui | Secret ≥ 32 caractères (`openssl rand -base64 32`) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Oui (admin) | Compte admin — `npm run admin:ensure` après migrate |
| `NODE_ENV` | Oui | `production` |
| `PORT` | Non | Port local Node (défaut `3010` dans les exemples) |
| `PUSHER_*` / `NEXT_PUBLIC_PUSHER_*` | Non | Realtime ; sans elles → polling HTTP |

Ne jamais committer `.env`.

Après `npx prisma migrate deploy` : `npm run admin:ensure` pour créer / mettre à jour le compte admin, puis connexion sur `/login` et accès via **Paramètres → Administration** (`/admin`).

Sécurité (headers, rate-limit, checklist VPS) : **[security-production.md](./security-production.md)**.

---

## 3. Déploiement applicatif

```bash
sudo mkdir -p /opt/pong-ai
sudo chown "$USER":"$USER" /opt/pong-ai
cd /opt/pong-ai
git clone <url-du-depot> .
# ou : rsync / git pull

cp deploy/env.production.example .env
nano .env   # DATABASE_URL, NEXTAUTH_*

npm ci
npx prisma migrate deploy
npx prisma generate
npm run build
```

### Option A — PM2 (recommandé)

```bash
npm i -g pm2
pm2 start deploy/ecosystem.config.cjs
pm2 save
pm2 startup   # suivre la commande affichée
pm2 status
```

### Option B — systemd

```bash
sudo cp deploy/systemd/pong-ai.service /etc/systemd/system/
# Adapter User=, WorkingDirectory=, EnvironmentFile=
sudo systemctl daemon-reload
sudo systemctl enable --now pong-ai
sudo systemctl status pong-ai
```

Vérifier en local sur le VPS :

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3010/
# → 200
```

---

## 4. Nginx + HTTPS

1. Copier `deploy/nginx/pong-ai.basillecorp.dev.conf` vers  
   `/etc/nginx/sites-available/pong-ai.basillecorp.dev.conf`
2. Symlink `sites-enabled`, `nginx -t`, `systemctl reload nginx`
3. DNS : enregistrement **A** (et **AAAA** si IPv6) de `pong-ai.basillecorp.dev` → IP du VPS  
   (**Fait** : domaine pointe vers `51.79.73.228`)
4. Certificat :

```bash
sudo certbot --nginx -d pong-ai.basillecorp.dev
```

---

## 5. PostgreSQL & sauvegardes

Créer la base / rôle (exemple) :

```sql
CREATE USER pong_ai WITH PASSWORD '...';
CREATE DATABASE pong_ai OWNER pong_ai;
```

`DATABASE_URL` :

```text
postgresql://pong_ai:MOT_DE_PASSE@127.0.0.1:5432/pong_ai?schema=public
```

Sauvegardes quotidiennes (cron) :

```bash
pg_dump -Fc "$DATABASE_URL" > /var/backups/pong-ai/$(date +%F).dump
# rétention 14 jours recommandée
```

Après restore : `npx prisma migrate deploy` si le schéma a évolué.

---

## 6. Mise à jour (release)

```bash
cd /opt/pong-ai
git pull
npm ci
npx prisma migrate deploy
npm run build
pm2 reload pong-ai   # ou : sudo systemctl restart pong-ai
```

Puis smoke :

```bash
BASE_URL=https://pong-ai.basillecorp.dev npm run smoke:prod
```

---

## 7. Smoke critique

Automatisé (`npm run smoke:prod`) :

- Accueil HTTPS
- Register / login
- Création PvIA + finish
- Historique (`/api/results`) + leaderboard + stats IA

Manuel :

- PvP : 2 navigateurs, même `gameId` / lien d’invitation
- Contrôles raquettes + score jusqu’à fin de match

Voir aussi `docs/smoke-prod.md`.

---

## 7bis. Déploiement automatique (GitHub Actions)

À chaque push sur `main`, le workflow `.github/workflows/deploy-production.yml`
se connecte en SSH au VPS, fait `git pull`, build, puis `pm2 reload`.

### Secrets GitHub (Settings → Secrets and variables → Actions)

| Secret | Exemple | Rôle |
|--------|---------|------|
| Secret | Exemple / rôle |
|--------|----------------|
| `VPS_HOST` | IP ou hostname du VPS |
| `VPS_PORT` | Port SSH |
| `VPS_USER` | Utilisateur SSH |
| `VPS_SSH_KEY` | Clé privée PEM (sans passphrase, ou agent) |
| `VPS_APP_DIR` | Optionnel — répertoire app (défaut `$HOME/pong-ai`) |

Prérequis sur le VPS : dépôt git cloné, Node 20+, PM2, `.env` déjà en place.

Déploiement manuel :

```bash
cp scripts/deploy.env.example scripts/deploy.env
# éditer scripts/deploy.env (VPS_HOST, VPS_USER, VPS_PORT, …)
bash scripts/deploy-vps.sh
# ou : Actions → Deploy production → Run workflow
```

---

## 8. Rollback rapide

```bash
cd /opt/pong-ai
git checkout <commit-précédent>
npm ci && npx prisma migrate deploy && npm run build
pm2 reload pong-ai
```

Restaurer un dump Postgres si migration destructive.

---

## 9. Diagnostic

| Symptôme | Piste |
|----------|--------|
| Page 200, API 500 | `DATABASE_URL` / migrations / droits PG |
| Login impossible | `NEXTAUTH_URL` ≠ URL publique, `NEXTAUTH_SECRET` |
| Matchs désync multi-onglets OK mais multi-serveurs KO | Plusieurs workers Node → rester à **1** instance |
| Lag / pas de Pusher | Normal : polling actif ; vérifier clés Pusher si utilisées |
| Cache `.next` / module manquant | `rm -rf .next && npm run build` puis reload |

Logs :

```bash
pm2 logs pong-ai
# ou
journalctl -u pong-ai -f
tail -f /var/log/nginx/access.log
```

---

## 10. Preview Vercel (optionnel, hors cible)

Vercel peut servir de **démo front**. Pour un jeu multijoueur autoritaire :

- configurer `DATABASE_URL` (Postgres managé) + `NEXTAUTH_*`
- accepter les limites serverless (état live en mémoire **non partagé** entre lambdas)

La référence d’architecture reste ce runbook VPS.
