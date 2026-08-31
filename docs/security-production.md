# Sécurité en production — Pong AI

Domaine : **https://pong-ai.basillecorp.dev**  
Complète le [runbook](./runbook-production.md).

## Correctifs déjà en place (code)

| Zone | Mesure |
|------|--------|
| Auth | E-mails normalisés ; bcrypt cost 12 ; MDP max 128 ; JWT `update` depuis Prisma ; cookies Secure en prod |
| Rate-limit | Register, login, create game, password, presence, matchmaking (mémoire process) |
| API | Parties humaines : GET live réservé aux participants ; activity sans IDs de match ; lobbies / présence derrière auth |
| Headers | CSP + X-Frame + nosniff + Referrer via `next.config.js` ; HSTS / limit_req dans Nginx |
| Infra locale | Postgres bind `127.0.0.1` ; placeholders dans `.env.example` |

## Checklist VPS (à faire / vérifier)

1. **Secrets**
   - `NEXTAUTH_SECRET` ≥ 32 octets aléatoires, **différent** du dev.
   - `DATABASE_URL` avec mot de passe fort ; Postgres **non** publié sur `0.0.0.0`.
   - Aucun `.env` dans git ni dans les backups publics.

2. **Réseau**
   - Pare-feu : seulement 22 (idéalement clé SSH + fail2ban), 80, 443.
   - Node (`3010`) et Postgres (`5432`) en **localhost uniquement**.
   - Appliquer / recharger le vhost `deploy/nginx/pong-ai.basillecorp.dev.conf` (limit_req + HSTS).

3. **TLS**
   - Certbot Let’s Encrypt à jour ; redirection HTTP → HTTPS.
   - Vérifier `NEXTAUTH_URL=https://…` (pas de http en prod).

4. **Process**
   - Un seul worker PM2 tant que le match store est en mémoire (sinon Redis — voir `docs/redis-store.md`).
   - `pm2` sans privilèges root pour l’app ; mises à jour via le script de deploy (rsync), pas d’écriture web dans le code.

5. **Observabilité**
   - Logs sans mots de passe / tokens.
   - Alerte disque / CPU ; `npm run smoke:prod` après chaque déploiement.

6. **Évolutions recommandées**
   - Rate-limit **Redis** (ou nginx seul) si plusieurs instances Node.
   - CAPTCHA ou preuve d’humain sur `/api/auth/register` si spam.
   - CSP plus stricte (retirer `'unsafe-eval'` quand Next le permet).
   - Backups Postgres chiffrés + test de restore.
   - Rotation périodique de `NEXTAUTH_SECRET` (invalide les sessions).
   - Scanner dépendances (`npm audit`, Dependabot) et images Docker.
   - Ne pas exposer d’outil d’admin sans auth forte (2FA / VPN).
   - Compte admin : `ADMIN_EMAIL` / `ADMIN_PASSWORD` forts + `npm run admin:ensure` ; URL `/admin` non indexée.

## Ce qui reste volontairement ouvert

- Modes **IA vs IA / démo** anonymes : utiles pour la landing ; plafonnés par rate-limit create + purge des matchs stale.
- Classement et stats IA : données agrégées publiques (pas d’e-mails).
