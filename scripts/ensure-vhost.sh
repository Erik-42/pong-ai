#!/usr/bin/env bash
# Vhost Nginx idempotent (HTTP → HTTPS + Certbot si DNS OK).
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
LIVE="/etc/letsencrypt/live/${FQDN}"

proxy_headers() {
  if [[ -f /etc/nginx/snippets/basille-proxy.conf ]]; then
    echo "        include snippets/basille-proxy.conf;"
  else
    cat <<'EOF'
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
EOF
  fi
}

write_http_only() {
  local proxy
  proxy="$(proxy_headers)"
  cat >"$SITE" <<NGINX
server {
    listen 80;
    listen [::]:80;
    server_name ${FQDN};

    location / {
        proxy_pass http://${UPSTREAM};
${proxy}
    }
}
NGINX
}

write_https() {
  local proxy
  proxy="$(proxy_headers)"
  cat >"$SITE" <<NGINX
server {
    listen 80;
    listen [::]:80;
    server_name ${FQDN};
    return 301 https://\$host\$request_uri;
}

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name ${FQDN};

    ssl_certificate ${LIVE}/fullchain.pem;
    ssl_certificate_key ${LIVE}/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    location / {
        proxy_pass http://${UPSTREAM};
${proxy}
    }
}
NGINX
}

ln -sfn "$SITE" "/etc/nginx/sites-enabled/basille-${APP_NAME}"
rm -f /etc/nginx/sites-enabled/default
systemctl enable --now nginx >/dev/null 2>&1 || true

# Cert déjà là → vhost HTTPS propre + MAJ upstream
if [[ -f "${LIVE}/fullchain.pem" && -f "${LIVE}/privkey.pem" ]]; then
  write_https
  nginx -t
  systemctl reload nginx
  echo "VHOST_OK https://${FQDN} (cert existant, upstream → ${UPSTREAM})"
  exit 0
fi

# Sinon : HTTP d'abord pour le challenge ACME
write_http_only
nginx -t
systemctl reload nginx
echo "VHOST_OK http://${FQDN} → ${UPSTREAM}"

SERVER_IP="$(curl -4 -fsS --max-time 5 ifconfig.me 2>/dev/null || true)"
RESOLVED="$(getent ahostsv4 "$FQDN" | awk '{print $1; exit}' || true)"
# IPs connues basile / château (wildcard staging ou ifconfig.me flaky)
KNOWN_OK=" ${SERVER_IP} 51.79.73.228 10.13.13.8 51.79.20.240 10.13.13.7 "
echo "DNS ${FQDN} → ${RESOLVED:-absent} (hôte: ${SERVER_IP:-?})"

dns_ok=0
if [[ -n "$RESOLVED" && "$KNOWN_OK" == *" ${RESOLVED} "* ]]; then
  dns_ok=1
fi

if [[ "$dns_ok" -eq 1 ]]; then
  # ssl-dhparams parfois absent sur install minimale
  if [[ ! -f /etc/letsencrypt/ssl-dhparams.pem ]]; then
    mkdir -p /etc/letsencrypt
    openssl dhparam -out /etc/letsencrypt/ssl-dhparams.pem 2048
  fi
  if [[ ! -f /etc/letsencrypt/options-ssl-nginx.conf ]]; then
    curl -fsSL -o /etc/letsencrypt/options-ssl-nginx.conf \
      https://raw.githubusercontent.com/certbot/certbot/master/certbot-nginx/certbot_nginx/_internal/tls_configs/options-ssl-nginx.conf \
      || true
  fi

  certbot certonly --nginx -d "$FQDN" --non-interactive --agree-tos -m "$EMAIL" --keep-until-expiring
  if [[ ! -f "${LIVE}/fullchain.pem" ]]; then
    echo "HTTPS_FAIL: certificat absent après certbot pour ${FQDN}" >&2
    exit 1
  fi
  write_https
  nginx -t
  systemctl reload nginx
  echo "HTTPS_OK https://${FQDN}"
else
  echo "DNS_PENDING: créer A ${FQDN} → ${SERVER_IP:-IP_PUBLIQUE} puis relancer ce script (ou le job staging)."
  echo "HTTPS_SKIP: vhost HTTP seulement pour l'instant."
fi
