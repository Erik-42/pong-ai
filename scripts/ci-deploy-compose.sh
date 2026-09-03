#!/usr/bin/env bash
# Déploie pong-ai (app + Postgres) via docker compose sur basile (staging) ou château (prod).
#
# Le runner GitLab tourne dans un conteneur : staging et prod passent par SSH
# sur l'hôte où vivent /opt/basille/apps/…/.env (hors git).
#
# Variables obligatoires :
#   DEPLOY_TARGET   staging | prod
#   APP_NAME        slug (ex. pong-ai)
#   IMAGE           registry sans tag
#   TAG             commit sha ou tag
#   HOST_PORT       8099 staging · 3010 prod
#   CI_REGISTRY CI_REGISTRY_USER CI_REGISTRY_PASSWORD
#
# SSH : clé /basille/cicd/id_ed25519 (runner) ou SSH_PRIVATE_KEY_PROD (GitLab)
# Staging : STAGING_SSH_HOST (défaut 172.17.0.1) · Prod : PROD_SSH_HOST
#
# Prod château : le registry FQDN est filtré Nginx ops (403) — le runner tire
# l'image puis docker save|load via SSH (pas de docker pull sur le château).
set -euo pipefail

DEPLOY_TARGET="${DEPLOY_TARGET:-}"
APP_NAME="${APP_NAME:-}"
IMAGE="${IMAGE:-}"
TAG="${TAG:-}"
HOST_PORT="${HOST_PORT:-}"
DEPLOY_SSH_USER="${DEPLOY_SSH_USER:-leonard}"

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
  SSH_HOST="${STAGING_SSH_HOST:-172.17.0.1}"
elif [[ "$DEPLOY_TARGET" == "prod" ]]; then
  SUFFIX=""
  ENV_DIR="/opt/basille/apps/${APP_NAME}"
  DATA_DIR="/opt/basille/data/${APP_NAME}/postgres"
  DB_CONTAINER_NAME="basille-${APP_NAME}-db"
  APP_CONTAINER_NAME="basille-${APP_NAME}"
  NETWORK_NAME="pong_ai_internal"
  COMPOSE_PROJECT_NAME="${APP_NAME}"
  SSH_HOST="${PROD_SSH_HOST:-51.79.20.240}"
else
  echo "DEPLOY_TARGET invalide: $DEPLOY_TARGET" >&2
  exit 1
fi

COMPOSE_FILE="deploy/docker-compose.yml"
if [[ ! -f "$COMPOSE_FILE" ]]; then
  echo "FATAL: $COMPOSE_FILE introuvable dans le workspace CI" >&2
  exit 1
fi

resolve_ssh_key() {
  KEYFILE=/tmp/basille_deploy
  if [[ -f /basille/cicd/id_ed25519 ]]; then
    cp /basille/cicd/id_ed25519 "$KEYFILE"
  elif [[ -n "${SSH_PRIVATE_KEY_PROD:-}" ]]; then
    if [[ -f "${SSH_PRIVATE_KEY_PROD}" ]]; then
      cp "${SSH_PRIVATE_KEY_PROD}" "$KEYFILE"
    else
      printf '%s\n' "${SSH_PRIVATE_KEY_PROD}" | tr -d '\r' >"$KEYFILE"
    fi
  else
    echo "FATAL: clé SSH absente (/basille/cicd/id_ed25519 ou SSH_PRIVATE_KEY_PROD)" >&2
    exit 1
  fi
  chmod 600 "$KEYFILE"
}

transfer_image_to_host() {
  local ssh_host="$1"
  echo "==> pull image sur le runner (${IMAGE}:${TAG}) ==="
  echo "$CI_REGISTRY_PASSWORD" | docker login -u "$CI_REGISTRY_USER" --password-stdin "$CI_REGISTRY"
  docker pull "${IMAGE}:${TAG}"
  echo "==> transfert image → ${ssh_host} (docker save|load) ==="
  docker save "${IMAGE}:${TAG}" | gzip -1 | \
    ssh -i "$KEYFILE" -o BatchMode=yes -o IdentitiesOnly=yes \
      "${DEPLOY_SSH_USER}@${ssh_host}" 'gunzip | docker load'
}

deploy_via_ssh() {
  local ssh_host="$1"
  local env_label="$2"
  local skip_pull="${3:-}"

  resolve_ssh_key
  ssh-keyscan -H "$ssh_host" 10.13.13.8 51.79.73.228 >>~/.ssh/known_hosts 2>/dev/null || true

  if [[ -n "$skip_pull" ]]; then
    transfer_image_to_host "$ssh_host"
  fi

  REMOTE_TAR="/tmp/${APP_NAME}-deploy-$$.tar.gz"
  tar -czf "$REMOTE_TAR" "$COMPOSE_FILE"
  scp -i "$KEYFILE" -o BatchMode=yes -o IdentitiesOnly=yes "$REMOTE_TAR" \
    "${DEPLOY_SSH_USER}@${ssh_host}:/tmp/${APP_NAME}-compose.tgz"
  rm -f "$REMOTE_TAR"

  ssh -i "$KEYFILE" -o BatchMode=yes -o IdentitiesOnly=yes \
    "${DEPLOY_SSH_USER}@${ssh_host}" \
    "CI_REGISTRY='${CI_REGISTRY}' CI_REGISTRY_USER='${CI_REGISTRY_USER}' CI_REGISTRY_PASSWORD='${CI_REGISTRY_PASSWORD}' bash -s" <<REMOTE
set -euo pipefail
mkdir -p "${ENV_DIR}/deploy" "${DATA_DIR}"
tar -xzf /tmp/${APP_NAME}-compose.tgz -C "${ENV_DIR}/deploy" --strip-components=1
rm -f /tmp/${APP_NAME}-compose.tgz

if [[ ! -f "${ENV_DIR}/.env" || ! -f "${ENV_DIR}/.env.postgres" ]]; then
  echo "FATAL: ${ENV_DIR}/.env et .env.postgres requis sur ${env_label} (une fois, hors git)." >&2
  echo "Voir deploy/env.production.example et docs/runbook-production.md" >&2
  exit 1
fi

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
docker compose -f deploy/docker-compose.yml down --remove-orphans 2>/dev/null || true
docker rm -f "${APP_CONTAINER_NAME}" "${DB_CONTAINER_NAME}" 2>/dev/null || true

if [[ -z "${skip_pull}" ]]; then
  echo "\${CI_REGISTRY_PASSWORD}" | docker login -u "\${CI_REGISTRY_USER}" --password-stdin "\${CI_REGISTRY}"
  docker compose -f deploy/docker-compose.yml pull app
fi

docker compose -f deploy/docker-compose.yml up -d --wait
docker compose -f deploy/docker-compose.yml exec -T app \
  node node_modules/prisma/build/index.js migrate deploy
docker compose -f deploy/docker-compose.yml exec -T app node scripts/ensure-admin.cjs 2>/dev/null || true
docker compose -f deploy/docker-compose.yml ps
curl -sS -o /dev/null -w "local_http=%{http_code}\\n" "http://127.0.0.1:${HOST_PORT}/" || true
echo COMPOSE_DEPLOY_OK ${APP_CONTAINER_NAME}
REMOTE
}

if [[ "$DEPLOY_TARGET" == "staging" ]]; then
  echo "==> compose staging via SSH ${SSH_HOST} ==="
  deploy_via_ssh "$SSH_HOST" "basile (staging)"
  exit 0
fi

echo "==> compose prod via SSH ${SSH_HOST} ==="
deploy_via_ssh "$SSH_HOST" "le château (prod)" "1"
