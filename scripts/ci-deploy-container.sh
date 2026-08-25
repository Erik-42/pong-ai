#!/usr/bin/env bash
# Déploie l'image sur l'hôte (docker.sock) après le vhost.
# Variables : APP_NAME IMAGE TAG HOST_PORT CI_REGISTRY CI_REGISTRY_USER CI_REGISTRY_PASSWORD
# Optionnel : CONTAINER_NAME (défaut ${APP_NAME}-prod)
set -euo pipefail

APP_NAME="${APP_NAME:-}"
IMAGE="${IMAGE:-}"
TAG="${TAG:-}"
HOST_PORT="${HOST_PORT:-}"
NAME="${CONTAINER_NAME:-${APP_NAME}-prod}"

if [[ -z "$APP_NAME" || -z "$IMAGE" || -z "$TAG" || -z "$HOST_PORT" ]]; then
  echo "APP_NAME IMAGE TAG HOST_PORT requis" >&2
  exit 1
fi

# tmpfs : image nginx alpine en USER nginx ne peut pas écrire /var/cache/nginx
# (sinon crash loop « Permission denied » sur client_temp).
DOCKER_RUN_OPTS=(
  -d
  --name "$NAME"
  --restart unless-stopped
  -p "127.0.0.1:${HOST_PORT}:80"
  --tmpfs /var/cache/nginx:rw,mode=1777
  --tmpfs /var/run:rw,mode=1777
  --tmpfs /tmp:rw,mode=1777
)

echo "$CI_REGISTRY_PASSWORD" | docker login -u "$CI_REGISTRY_USER" --password-stdin "$CI_REGISTRY"
docker pull "${IMAGE}:${TAG}"
docker rm -f "$NAME" || true
docker run "${DOCKER_RUN_OPTS[@]}" "${IMAGE}:${TAG}"
docker ps --filter "name=${NAME}"
echo "CONTAINER_OK ${NAME}"
