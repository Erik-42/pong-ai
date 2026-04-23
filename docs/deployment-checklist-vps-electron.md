# Checklist — Production VPS (usage privé) + bureau Electron

Objectifs : accéder à **Easy-Novels depuis Internet** (navigateur) et lancer une **fenêtre applicative** sur **Linux** et **Windows** (Electron) pointant vers la même instance.

---

## Phase A — Préparation (avant le VPS)

- [ ] **Nom de domaine** (ou sous-domaine) pointant vers l’IP du VPS (enregistrements **A** / **AAAA**).
- [ ] **Certificat TLS** prévu (recommandé : **Let’s Encrypt** via Certbot + Nginx).
- [ ] **Secrets** générés localement (ne pas les commiter) :
  - [ ] `JWT_SECRET` : chaîne longue et aléatoire (32+ caractères).
  - [ ] Mots de passe **CouchDB** admin distincts des exemples `admin` / `admin`.
- [ ] Décider où tourne **CouchDB** : même VPS (Docker) ou instance distante ; noter l’**URL publique HTTPS** joignable par le **navigateur** (CORS + certificat valides).
- [ ] **GitLab** : URL de ton instance (HTTPS) et éventuellement PAT de test.
- [ ] Lire `backend/.env.example` et `deploy/env.production.backend.example` (ce dépôt).

---

## Phase B — VPS : système et réseau

- [ ] VPS à jour (`apt upgrade` ou équivalent), fuseau horaire correct.
- [ ] Pare-feu : ouvrir **22** (SSH), **80** et **443** (HTTP/HTTPS). **Ne pas** exposer **8080** (backend Node) ni **5984** (CouchDB) publiquement si Nginx fait office de front ; CouchDB reste accessible au navigateur **uniquement** via HTTPS derrière le même domaine ou un sous-domaine dédié avec TLS.
- [ ] **Nginx** (ou Caddy) installé en reverse proxy TLS.
- [ ] Déployer les fichiers du dépôt (git clone, rsync, etc.) dans un répertoire fixe, ex. `/opt/easy-novels`.

---

## Phase C — Backend Node (production)

- [ ] Node.js **LTS** installé (20.x ou 22.x recommandé).
- [ ] Dans `backend/` : `npm ci --omit=dev` (ou `npm install --omit=dev`).
- [ ] Créer le répertoire parent du fichier SQLite : `mkdir -p "$(dirname /chemin/vers/blobs.sqlite)"` (voir `SQLITE_PATH` dans `.env`).
- [ ] Copier `deploy/env.production.backend.example` vers `backend/.env` et **remplir toutes les valeurs** (notamment `NODE_ENV=production`, `JWT_SECRET`, `CORS_ORIGIN`, CouchDB, `ADMIN_BOOTSTRAP_EMAILS` avec **ton** e-mail admin).
- [ ] `CORS_ORIGIN` : en usage privé réel, mettre l’**origine exacte** du front, ex. `https://novels.example.com` (pas `*` si tu peux l’éviter). Si tu utilises aussi l’app Electron chargée en `https://…`, une seule origine suffit (même URL que le site).
- [ ] Tester en local sur le VPS : `cd backend && node index.js` puis `curl -s http://127.0.0.1:8080/healthz` → `{"ok":true}`.
- [ ] Installer le service **systemd** : copier `deploy/systemd/easy-novels-backend.service.example` vers `/etc/systemd/system/easy-novels-backend.service`, adapter chemins et utilisateur, puis :
  - `sudo systemctl daemon-reload`
  - `sudo systemctl enable --now easy-novels-backend`
  - `sudo systemctl status easy-novels-backend`

---

## Phase D — Front statique (navigateur)

- [ ] Sur ta machine de build **ou** sur le VPS : dans `client/`, construire sans `VITE_BACKEND_BASE_URL` si Nginx sert le **même** domaine que l’API sous `/api` (recommandé). Commande : voir `scripts/build-production-web.sh`.
- [ ] Copier le contenu de `client/dist/` vers le répertoire servi par Nginx (ex. `/var/www/easy-novels/client/dist`).
- [ ] Configurer Nginx d’après `deploy/nginx/easy-novels.example.conf` (adapter `server_name`, chemins `root`, `ssl_certificate`).
- [ ] Vérifier dans le navigateur : `https://novels.example.com` charge l’app, connexion / inscription OK.
- [ ] **CouchDB** : depuis l’UI, synchro ou « rafraîchir connexion » sans erreur CORS (configurer Couch + proxy si besoin, voir commentaires dans `backend/.env.example`).

---

## Phase E — Application Electron (Linux + Windows)

- [ ] Sur une machine de développement avec Node.js : `cd electron && npm install`.
- [ ] Définir l’URL de ton instance : soit variable d’environnement `EASY_NOVELS_APP_URL=https://novels.example.com`, soit fichier `easy-novels.config.json` (voir `electron/easy-novels.config.example.json`) placé à côté de l’exécutable **ou** dans le dossier userData (documenté dans `electron/README.md`).
- [ ] Développement : `npm run start:dev` (ouvre `http://localhost:5173` — lance le client Vite en parallèle).
- [ ] Build installateur (sur la machine cible ou une CI adaptée) :
  - Linux : `cd electron && npm install && npm run dist:linux` → AppImage dans `electron/dist-out/`.
  - Windows : `npm run dist:win` → portable / NSIS (souvent depuis une machine **Windows** ; depuis Linux il faut parfois **Wine** / image CI Windows).
- [ ] Tester les binaires sur une machine réelle : la fenêtre doit afficher ton site HTTPS et permettre login / usage comme dans le navigateur.

---

## Phase F — Sauvegardes et maintenance (privé mais critique)

- [ ] Sauvegarde régulière du fichier **SQLite** (`blobs.sqlite` / `SQLITE_PATH`) et des volumes **CouchDB**.
- [ ] Vérifier l’espace disque et les journaux : `journalctl -u easy-novels-backend -f`, logs Nginx.

---

## Fichiers fournis dans ce dépôt

| Élément | Rôle |
|--------|------|
| `deploy/nginx/easy-novels.example.conf` | Modèle reverse proxy + TLS + SPA + `/api` |
| `deploy/systemd/easy-novels-backend.service.example` | Service systemd pour le backend |
| `deploy/env.production.backend.example` | Variables d’environnement production |
| `scripts/build-production-web.sh` | Build du client pour déploiement « même origine » |
| `electron/` | Shell Electron + `electron-builder` (Linux / Windows) |
| `docs/deployment-checklist-vps-electron.md` | Cette checklist |

---

## Limites assumées (usage privé / test réel)

- Secrets **Couch / GitLab admin** dans SQLite (administration) restent **en clair** dans la base : protège l’accès au VPS et aux fichiers.
- **SQLite + sql.js** : adapté à un petit nombre d’utilisateurs ; pas du « web scale » sans migration DB.
- **Electron** : l’approche retenue charge ton **site HTTPS** (comme un navigateur dédié) ; pas d’embarquement du `dist` dans l’installateur par défaut (plus simple pour CORS, PWA et mises à jour du front).

---

Une fois toutes les cases cochées, tu as une boucle complète : **Internet (HTTPS)** + **bureau Linux/Windows** pour les tests en conditions réelles.
