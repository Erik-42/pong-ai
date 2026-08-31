#!/usr/bin/env bash
# ⚠️  OBSOLÈTE — préférer GitLab CI/CD (voir AGENTS.md, .gitlab-ci.yml, deploy_prod Play).
# Secours manuel uniquement si la CI est indisponible.
#
# Déploiement / mise à jour Pong AI sur le VPS.
#
# Usage :
#   1. cp scripts/deploy.env.example scripts/deploy.env
#   2. Renseigner scripts/deploy.env (gitignoré via *.env)
#   3. bash scripts/deploy-vps.sh
#
# Ou exporter les variables dans le shell / CI (jamais en dur dans ce fichier).

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEPLOY_ENV="${DEPLOY_ENV:-$SCRIPT_DIR/deploy.env}"

if [[ -f "$DEPLOY_ENV" ]]; then
  # shellcheck disable=SC1090
  set -a
  # shellcheck source=/dev/null
  source "$DEPLOY_ENV"
  set +a
fi

require_var() {
  local name="$1"
  if [[ -z "${!name:-}" ]]; then
    echo "Erreur: $name manquant." >&2
    echo "Copie scripts/deploy.env.example → scripts/deploy.env et renseigne les valeurs," >&2
    echo "ou exporte $name avant d’appeler ce script." >&2
    exit 1
  fi
}

require_var VPS_HOST
require_var VPS_USER

VPS_PORT="${VPS_PORT:-22}"
APP_DIR="${APP_DIR:-}"
REPO_URL="${REPO_URL:-https://github.com/Erik-42/pong-ai.git}"
APP_PORT="${APP_PORT:-3010}"
DOMAIN="${DOMAIN:-pong-ai.basillecorp.dev}"

if [[ -z "$APP_DIR" ]]; then
  # Chemin distant relatif au home SSH (évalué sur le serveur, pas d’user en clair).
  APP_DIR='$HOME/pong-ai'
fi

# Masquage pour les logs (ne jamais afficher host/user/port en clair).
mask_host() {
  local h="$1"
  local n=${#h}
  if (( n <= 4 )); then
    echo "****"
    return
  fi
  echo "${h:0:2}****${h: -2}"
}

MASKED_TARGET="$(mask_host "$VPS_USER")@$(mask_host "$VPS_HOST"):****"

SSH_OPTS=(-p "$VPS_PORT" -o BatchMode=yes -o StrictHostKeyChecking=yes)
if [[ -n "${VPS_SSH_KEY:-}" ]]; then
  SSH_OPTS+=(-i "$VPS_SSH_KEY")
fi
SSH=(ssh "${SSH_OPTS[@]}" "${VPS_USER}@${VPS_HOST}")

echo "==> Connexion SSH (${MASKED_TARGET})"
"${SSH[@]}" 'echo connected; hostname; node -v 2>/dev/null || true; npm -v 2>/dev/null || true'

echo "==> Déploiement distant"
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
  echo "ATTENTION: édite .env — DATABASE_URL obligatoire"
fi

npm ci
npx prisma migrate deploy
npx prisma generate
npm run build

if ! command -v pm2 >/dev/null; then
  sudo npm i -g pm2
fi

sed -i "s|cwd: '/opt/pong-ai'|cwd: '\$APP_DIR'|" deploy/ecosystem.config.cjs || true

if pm2 describe pong-ai >/dev/null 2>&1; then
  pm2 reload deploy/ecosystem.config.cjs --update-env
else
  PORT=\$APP_PORT pm2 start deploy/ecosystem.config.cjs
fi
pm2 save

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
echo "Vérifie le DNS A de ${DOMAIN} (cible = IP du VPS, pas Vercel)."
echo "Puis: BASE_URL=https://${DOMAIN} npm run smoke:prod"
