#!/usr/bin/env bash
# Vhost Nginx idempotent (HTTP + Certbot si DNS OK).
# À lancer SUR la machine cible (chateau / basile), avec sudo.
#
# Variables :
#   APP_NAME   id app (slug)
#   FQDN       ex. mon-app.basillecorp.dev
#   UPSTREAM   ex. 127.0.0.1:8091
#   EMAIL      Let's Encrypt (défaut contact@basillecorp.dev)
set -euo pipefail

APP_NAME="${APP_NAME:-}"
FQDN="${FQDN:-}"
UPSTREAM="${UPSTREAM:-}"
EMAIL="${BASILLE_CERT_EMAIL:-contact@basillecorp.dev}"

if [[ -z "$APP_NAME" || -z "$FQDN" || -z "$UPSTREAM" ]]; then
  echo "Usage: APP_NAME=… FQDN=… UPSTREAM=127.0.0.1:PORT sudo -E $0" >&2
  exit 1
fi

if ! command -v nginx >/dev/null 2>&1 || ! command -v certbot >/dev/null 2>&1; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq
  apt-get install -y -qq nginx certbot python3-certbot-nginx
fi

SITE="/etc/nginx/sites-available/basille-${APP_NAME}"
if [[ -f "$SITE" ]] && grep -qE 'listen \[?::\]?:?443|listen 443' "$SITE"; then
  sed -i "s|proxy_pass http://[^;]*;|proxy_pass http://${UPSTREAM};|" "$SITE"
  nginx -t
  systemctl reload nginx
  echo "VHOST_OK https://${FQDN} (déjà TLS, upstream → ${UPSTREAM})"
  exit 0
fi

PROXY_INC=""
if [[ -f /etc/nginx/snippets/basille-proxy.conf ]]; then
  PROXY_INC="        include snippets/basille-proxy.conf;"
else
  PROXY_INC="        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;"
fi
SEC_INC=""
if [[ -f /etc/nginx/snippets/basille-security-http.conf ]]; then
  SEC_INC="    include snippets/basille-security-http.conf;"
fi

cat >"$SITE" <<NGINX
server {
    listen 80;
    listen [::]:80;
    server_name ${FQDN};
${SEC_INC}
    location / {
        proxy_pass http://${UPSTREAM};
${PROXY_INC}
    }
}
NGINX

ln -sfn "$SITE" "/etc/nginx/sites-enabled/basille-${APP_NAME}"
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl enable --now nginx
systemctl reload nginx
echo "VHOST_OK http://${FQDN} → ${UPSTREAM}"

SERVER_IP="$(curl -4 -fsS --max-time 5 ifconfig.me 2>/dev/null || true)"
RESOLVED="$(getent ahostsv4 "$FQDN" | awk '{print $1; exit}' || true)"
echo "DNS ${FQDN} → ${RESOLVED:-absent} (hôte: ${SERVER_IP:-?})"

if [[ -n "$RESOLVED" && -n "$SERVER_IP" && "$RESOLVED" == "$SERVER_IP" ]]; then
  certbot --nginx -d "$FQDN" --non-interactive --agree-tos -m "$EMAIL" --redirect || true
  nginx -t && systemctl reload nginx
  echo "HTTPS_OK https://${FQDN}"
else
  echo "DNS_PENDING: créer A ${FQDN} → ${SERVER_IP:-IP_PUBLIQUE} puis relancer ce script (ou le job Play)."
fi
