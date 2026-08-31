#!/usr/bin/env bash
# Déploie pong-ai (app + Postgres) via docker compose sur basile (staging) ou château (prod).
#
# Variables obligatoires :
#   DEPLOY_TARGET   staging | prod
#   APP_NAME        slug (ex. pong-ai)
#   IMAGE           registry sans tag
#   TAG             commit sha ou tag
#   HOST_PORT       8099 staging · 3010 prod
#   CI_REGISTRY CI_REGISTRY_USER CI_REGISTRY_PASSWORD
#
# Prod uniquement :
#   PROD_SSH_HOST DEPLOY_SSH_USER SSH_PRIVATE_KEY_PROD (ou clé fichier)
set -euo pipefail

DEPLOY_TARGET="${DEPLOY_TARGET:-}"
APP_NAME="${APP_NAME:-}"
IMAGE="${IMAGE:-}"
TAG="${TAG:-}"
HOST_PORT="${HOST_PORT:-}"

if [[ -z "$DEPLOY_TARGET" || -z "$APP_NAME" || -z "$IMAGE" || -z "$TAG" || -z "$HOST_PORT" ]]; then
  echo "DEPLOY_TARGET APP_NAME IMAGE TAG HOST_PORT requis" >&2
  exit 1
fi

if [[ "$DEPLOY_TARGET" == "staging" ]]; then
  SUFFIX="-staging"
  ENV_DIR="/opt/basille/apps/${APP_NAME}${SUFFIX}"
  DATA_DIR="/opt/basille/data/${APP_NAME}${SUFFIX}/postgres"
  DB_CONTAINER_NAME="${APP_NAME}-staging-db"
  APP_CONTAINER_NAME="${APP_NAME}-staging"
  NETWORK_NAME="${APP_NAME}_staging_internal"
  COMPOSE_PROJECT_NAME="${APP_NAME}-staging"
elif [[ "$DEPLOY_TARGET" == "prod" ]]; then
  SUFFIX=""
  ENV_DIR="/opt/basille/apps/${APP_NAME}"
  DATA_DIR="/opt/basille/data/${APP_NAME}/postgres"
  DB_CONTAINER_NAME="basille-${APP_NAME}-db"
  APP_CONTAINER_NAME="basille-${APP_NAME}"
  NETWORK_NAME="pong_ai_internal"
  COMPOSE_PROJECT_NAME="${APP_NAME}"
else
  echo "DEPLOY_TARGET invalide: $DEPLOY_TARGET" >&2
  exit 1
fi

COMPOSE_FILE="deploy/docker-compose.yml"
if [[ ! -f "$COMPOSE_FILE" ]]; then
  echo "FATAL: $COMPOSE_FILE introuvable dans le workspace CI" >&2
  exit 1
fi

run_deploy() {
  local target_dir="$1"
  mkdir -p "${target_dir}/deploy" "${DATA_DIR}"
  cp "$COMPOSE_FILE" "${target_dir}/deploy/docker-compose.yml"

  if [[ ! -f "${target_dir}/.env" || ! -f "${target_dir}/.env.postgres" ]]; then
    echo "FATAL: ${target_dir}/.env et .env.postgres requis (une fois, hors git)." >&2
    echo "Voir deploy/env.production.example et docs/runbook-production.md" >&2
    exit 1
  fi

  echo "$CI_REGISTRY_PASSWORD" | docker login -u "$CI_REGISTRY_USER" --password-stdin "$CI_REGISTRY"

  export DEPLOY_IMAGE="$IMAGE"
  export DEPLOY_TAG="$TAG"
  export HOST_PORT="$HOST_PORT"
  export DATA_DIR="$DATA_DIR"
  export DB_CONTAINER_NAME="$DB_CONTAINER_NAME"
  export APP_CONTAINER_NAME="$APP_CONTAINER_NAME"
  export NETWORK_NAME="$NETWORK_NAME"
  export ENV_DIR="$target_dir"
  export COMPOSE_PROJECT_NAME="$COMPOSE_PROJECT_NAME"

  cd "$target_dir"
  docker compose -f deploy/docker-compose.yml pull app
  docker compose -f deploy/docker-compose.yml up -d

  echo "==> Prisma migrate"
  docker compose -f deploy/docker-compose.yml exec -T app \
    node node_modules/prisma/build/index.js migrate deploy

  if docker compose -f deploy/docker-compose.yml exec -T app test -f scripts/ensure-admin.cjs; then
    docker compose -f deploy/docker-compose.yml exec -T app node scripts/ensure-admin.cjs || true
  fi

  docker compose -f deploy/docker-compose.yml ps
  curl -sS -o /dev/null -w "local_http=%{http_code}\n" "http://127.0.0.1:${HOST_PORT}/" || true
  echo "COMPOSE_DEPLOY_OK ${APP_CONTAINER_NAME}"
}

if [[ "$DEPLOY_TARGET" == "staging" ]]; then
  run_deploy "$ENV_DIR"
  exit 0
fi

# ── prod via SSH château ─────────────────────────────────────────────
PROD_SSH_HOST="${PROD_SSH_HOST:-51.79.20.240}"
DEPLOY_SSH_USER="${DEPLOY_SSH_USER:-leonard}"

if [[ -z "${SSH_PRIVATE_KEY_PROD:-}" ]]; then
  echo "SSH_PRIVATE_KEY_PROD absent (groupe GitLab basille)" >&2
  exit 1
fi

KEYFILE=/tmp/basille_deploy
if [[ -f "${SSH_PRIVATE_KEY_PROD}" ]]; then
  cp "${SSH_PRIVATE_KEY_PROD}" "$KEYFILE"
else
  printf '%s\n' "${SSH_PRIVATE_KEY_PROD}" | tr -d '\r' >"$KEYFILE"
fi
chmod 600 "$KEYFILE"
ssh-keyscan -H "$PROD_SSH_HOST" >>~/.ssh/known_hosts 2>/dev/null || true

REMOTE_TAR="/tmp/${APP_NAME}-deploy-$$.tar.gz"
tar -czf "$REMOTE_TAR" "$COMPOSE_FILE"
scp -i "$KEYFILE" -o BatchMode=yes -o IdentitiesOnly=yes "$REMOTE_TAR" \
  "${DEPLOY_SSH_USER}@${PROD_SSH_HOST}:/tmp/pong-ai-compose.tgz"
rm -f "$REMOTE_TAR"

ssh -i "$KEYFILE" -o BatchMode=yes -o IdentitiesOnly=yes \
  "${DEPLOY_SSH_USER}@${PROD_SSH_HOST}" \
  "CI_REGISTRY='${CI_REGISTRY}' CI_REGISTRY_USER='${CI_REGISTRY_USER}' CI_REGISTRY_PASSWORD='${CI_REGISTRY_PASSWORD}' bash -s" <<REMOTE
set -euo pipefail
mkdir -p "${ENV_DIR}/deploy" "${DATA_DIR}"
tar -xzf /tmp/pong-ai-compose.tgz -C "${ENV_DIR}/deploy" --strip-components=1
rm -f /tmp/pong-ai-compose.tgz

if [[ ! -f "${ENV_DIR}/.env" || ! -f "${ENV_DIR}/.env.postgres" ]]; then
  echo "FATAL: ${ENV_DIR}/.env et .env.postgres requis sur le château" >&2
  exit 1
fi

echo "\${CI_REGISTRY_PASSWORD}" | docker login -u "\${CI_REGISTRY_USER}" --password-stdin "\${CI_REGISTRY}"

export DEPLOY_IMAGE="${IMAGE}"
export DEPLOY_TAG="${TAG}"
export HOST_PORT="${HOST_PORT}"
export DATA_DIR="${DATA_DIR}"
export DB_CONTAINER_NAME="${DB_CONTAINER_NAME}"
export APP_CONTAINER_NAME="${APP_CONTAINER_NAME}"
export NETWORK_NAME="${NETWORK_NAME}"
export ENV_DIR="${ENV_DIR}"
export COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME}"

cd "${ENV_DIR}"
docker compose -f deploy/docker-compose.yml pull app
docker compose -f deploy/docker-compose.yml up -d
docker compose -f deploy/docker-compose.yml exec -T app \
  node node_modules/prisma/build/index.js migrate deploy
docker compose -f deploy/docker-compose.yml exec -T app node scripts/ensure-admin.cjs 2>/dev/null || true
docker compose -f deploy/docker-compose.yml ps
curl -sS -o /dev/null -w "local_http=%{http_code}\\n" "http://127.0.0.1:${HOST_PORT}/" || true
echo COMPOSE_DEPLOY_OK ${APP_CONTAINER_NAME}
REMOTE
