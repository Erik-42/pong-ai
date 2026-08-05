#!/usr/bin/env bash
# Déploiement / mise à jour Pong AI sur le VPS Basillecorp.
# Usage (depuis une machine avec clé SSH) :
#   bash scripts/deploy-vps.sh
# Variables optionnelles :
#   VPS_HOST=51.79.73.228 VPS_PORT=22021 VPS_USER=leonard APP_DIR=/opt/pong-ai

set -euo pipefail

VPS_HOST="${VPS_HOST:-51.79.73.228}"
VPS_PORT="${VPS_PORT:-22021}"
VPS_USER="${VPS_USER:-leonard}"
APP_DIR="${APP_DIR:-/home/leonard/pong-ai}"
REPO_URL="${REPO_URL:-https://github.com/Erik-42/pong-ai.git}"
APP_PORT="${APP_PORT:-3010}"
DOMAIN="${DOMAIN:-pong-ai.basillecorp.dev}"

SSH=(ssh -p "$VPS_PORT" -o StrictHostKeyChecking=accept-new "${VPS_USER}@${VPS_HOST}")

echo "==> Connexion ${VPS_USER}@${VPS_HOST}:${VPS_PORT}"
"${SSH[@]}" 'echo connected; hostname; node -v 2>/dev/null || true; npm -v 2>/dev/null || true'

echo "==> Déploiement distant dans ${APP_DIR}"
"${SSH[@]}" bash -s <<REMOTE
set -euo pipefail
APP_DIR="${APP_DIR}"
REPO_URL="${REPO_URL}"
APP_PORT="${APP_PORT}"
DOMAIN="${DOMAIN}"

if ! command -v node >/dev/null; then
  echo "Node.js manquant — installe Node 20 LTS puis relance."
  exit 1
fi

if [ ! -d "\$APP_DIR/.git" ]; then
  sudo mkdir -p "\$APP_DIR"
  sudo chown "\$USER":"\$USER" "\$APP_DIR"
  git clone "\$REPO_URL" "\$APP_DIR"
fi

cd "\$APP_DIR"
git fetch origin
git checkout main 2>/dev/null || git checkout master 2>/dev/null || true
git pull --ff-only || git pull

if [ ! -f .env ]; then
  cp deploy/env.production.example .env
  SECRET=\$(openssl rand -base64 32)
  sed -i "s|CHANGE_ME_openssl_rand_base64_32|\$SECRET|" .env
  sed -i "s|NEXTAUTH_URL=.*|NEXTAUTH_URL=\"https://\$DOMAIN\"|" .env
  sed -i "s|^PORT=.*|PORT=\$APP_PORT|" .env
  echo "ATTENTION: édite \$APP_DIR/.env — DATABASE_URL obligatoire"
fi

npm ci
npx prisma migrate deploy
npx prisma generate
npm run build

# PM2
if ! command -v pm2 >/dev/null; then
  sudo npm i -g pm2
fi

# Adapter cwd dans ecosystem pour le chemin réel
sed -i "s|cwd: '/opt/pong-ai'|cwd: '\$APP_DIR'|" deploy/ecosystem.config.cjs || true

if pm2 describe pong-ai >/dev/null 2>&1; then
  pm2 reload deploy/ecosystem.config.cjs --update-env
else
  PORT=\$APP_PORT pm2 start deploy/ecosystem.config.cjs
fi
pm2 save

# Nginx vhost si absent
NGINX_SRC="\$APP_DIR/deploy/nginx/pong-ai.basillecorp.dev.conf"
NGINX_DST="/etc/nginx/sites-available/pong-ai.basillecorp.dev.conf"
if [ -f "\$NGINX_SRC" ]; then
  sudo cp "\$NGINX_SRC" "\$NGINX_DST"
  sudo ln -sfn "\$NGINX_DST" /etc/nginx/sites-enabled/pong-ai.basillecorp.dev.conf
  sudo nginx -t && sudo systemctl reload nginx || true
fi

curl -sS -o /dev/null -w "local_http=%{http_code}\\n" "http://127.0.0.1:\${APP_PORT}/" || true
pm2 status pong-ai || true
echo "DONE_REMOTE"
REMOTE

echo "==> Déploiement terminé."
echo "Vérifie DNS A ${DOMAIN} → ${VPS_HOST} (pas Vercel)."
echo "Puis: BASE_URL=https://${DOMAIN} npm run smoke:prod"
