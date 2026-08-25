# AGENTS.md — Basille Corp

**Ce fichier est obligatoire à la racine de chaque projet.**  
Il s’adresse aux humains **et** aux agents IA (Cursor, Claude, Codex, Copilot, etc.).  
En cas de conflit : **instruction explicite de l’utilisateur pour cette session** > ce fichier > habitudes de l’agent.

Sauf consigne contraire **écrite dans le chat en cours**, tu DOIS respecter tout ce document.

---

## 0. Identité du projet (à remplir)

**Kind vaut `app` par défaut** (création d’une application). Ne mettre `ops` que pour le dépôt d’infra.

**Nom du dépôt Git** = nom de l’appli, **minuscules**, espaces remplacés par **`-`**.  
Exemple : `Easy Novels` → dépôt `easy-novels` → `Erik-42/easy-novels`.  
Le champ **Dépôt** et le chemin Git (**Origin**) utilisent **exactement** ce slug (pas un autre nom).

| Champ | Valeur |
|-------|--------|
| **Kind** | `app` |
| **Nom de l’appli** | `pong-ai` |
| **Dépôt** | `pong-ai` |
| **Groupe GitLab** | `basille/apps` |
| **Origin Git** | `ssh://git@gitlab.basillecorp.dev:2222/basille/apps/pong-ai.git` |
| **Miroir GitHub** | `Erik-42/pong-ai` |
| **Staging** | `https://pong-ai.staging.basillecorp.dev` |
| **Prod** | `https://pong-ai.basillecorp.dev` |

Si **Kind = `ops`** : ignore les URLs app ; la CI est **quality only** (pas de `deploy_staging` / `deploy_prod`). Voir §8. Origin GitHub = `Erik-42/<dépôt>` (même slug).

---

## 1. Flux (source de vérité)

```text
Dev (Cursor / agent)
    │  git push origin
    ▼
GitLab self-host  gitlab.basillecorp.dev  (port SSH git : 2222)
    ├─ mirror push → GitHub          Erik-42/<app>
    ├─ mirror push → GitLab.com      basille-corp-backup/<app>
    └─ CI
         quality (lint, tests, Trivy FS)     bloquant
         build + Trivy image                 bloquant (staging / main / tags v*)
         deploy_staging                      AUTOMATIQUE (branche staging)
         deploy_prod                         MANUEL — bouton Play uniquement
```

GitHub et GitLab.com sont des **copies**. Ce ne sont **pas** des origins de travail.

---

## 2. Git — tu DOIS

**Apps (`Kind = app`)**

- `origin` = **uniquement** GitLab self-host (`ssh://git@gitlab.basillecorp.dev:2222/basille/apps/<id>.git`).
- Pousser **une seule fois**, vers `origin`. Les miroirs mettent à jour GitHub et GitLab.com.
- Travailler sur `feature/<sujet>` → Merge Request vers **`staging`** → (après validation) MR / tag vers **`main`**.
- Branches **`main`** et **`staging`** : protégées. Pas de push direct. Pipeline **vert** obligatoire pour merger.

**Tous les projets**

- Messages de commit : français ou conventional commits (`feat:`, `fix:`, `chore:`) ; expliquer le **pourquoi**.
- Ne committer que si l’utilisateur le demande (sauf si le projet a une autre règle explicite).
- Ne jamais `--force` sur `main` / `staging`, ni `--no-verify`, sauf demande explicite.

## 3. Git — tu NE DOIS PAS

- Mettre GitHub ou GitLab.com en `origin` sur une **app**.
- Faire un second `git push` manuel vers GitHub / GitLab.com (divergence).
- Pousser uniquement vers GitHub / GitLab.com en contournant le self-host.
- Créer une app en ajoutant un Compose dans le dépôt **ops** « pour aller plus vite ».

---

## 4. Delivery

| Étape | Quand | Auto ? |
|-------|--------|--------|
| Lint + tests + Trivy FS | MR et chaque push | Oui, **bloquant** |
| Build image + Trivy image | `staging`, `main`, tags `v*` | Oui, **bloquant** |
| Staging (machine **basile**, labo) | merge sur `staging` | **Oui** |
| Production (machine **chateau**) | tag `vX.Y.Z` et/ou `main` | **Non** — job GitLab `deploy_prod` **Play** |

- Rien ne part en prod sans clic humain sur **Play**.
- Ne **jamais** passer `deploy_prod` en automatique (`when: on_success` sans `manual`).
- Au **premier Play** `deploy_prod` : **vhost Nginx château en premier**, puis le conteneur. Idempotent (re-Play OK).
- **Reste manuel = DNS** chez le registrar : `A <id>.basillecorp.dev → 51.79.20.240` et `A <id>.staging.basillecorp.dev → 51.79.73.228`. Pas de vhost à la main. Si le A n’est pas encore là, le vhost HTTP est créé ; Certbot passe au Play suivant.
- Images : `registry.basillecorp.dev/<groupe>/<app>:<sha>` — **pas** de tag `latest` en prod.
- Fronts Vercel : branchés sur le **miroir GitHub**, pas sur un remote GitHub local. Pas de job GitHub Actions de **deploy prod**.

Pipeline type (fichier `.gitlab-ci.yml` à la racine, issu du template ops) :

```text
quality: lint → test → trivy_fs
  → build → trivy_image
       → staging  → deploy_staging AUTO
       → tag v* / main → deploy_prod MANUAL
```

---

## 5. Travail quotidien (agent)

1. Lire ce fichier + `.gitlab-ci.yml` avant de modifier le flux git ou la CI.
2. Branche `feature/…` depuis `staging` (ou `main` si le projet n’a pas encore `staging` — alors **créer** `staging`).
3. Lint / tests locaux si possible, puis commit **si demandé**, `git push -u origin HEAD`.
4. Ouvrir une MR GitLab **vers `staging`**. Corriger tant que le pipeline est rouge.
5. Après merge `staging` : vérifier `https://<id>.staging.basillecorp.dev`.
6. Prod : **ne pas déployer**. Proposer un tag `vX.Y.Z` et rappeler le bouton **Play**.

### Nouvelle application métier

Ne se crée **pas** dans le dépôt ops. Depuis le dépôt ops, dans un terminal :

```bash
bash scripts/48-new-app.sh <id-app> --port <port>
git clone ssh://git@gitlab.basillecorp.dev:2222/basille/apps/<id-app>.git
```

Ouvrir **le clone** dans Cursor (`AGENTS.md` est déjà dans le skeleton).  
Il reste le **DNS** ; le vhost Nginx se fait tout seul au premier `deploy_prod` (Play), **avant** le conteneur.

---

## 6. Secrets

**Interdit** : coller un token, mot de passe, clé privée, kubeconfig dans le chat, un `.md` commité, un `.env` suivi par git, un YAML de CI en clair.

| OK dans git | Hors git |
|-------------|----------|
| Noms de variables (`GITLAB_SELFHOST_TOKEN`, `STAGING_HOST_PORT`) | Valeurs `glpat-`, `ghp_`, `vck_`, mots de passe |
| `*.example` vides | `.env`, `*.pem`, `*credentials*.json` |

Stockage : **Vaultwarden** ou fichier local gitignored.  
Variables GitLab groupe `basille` : **masked + protected**, un token par usage, rotation ≤ 90 jours.

Si un secret a fuité dans git : **rotation immédiate**, puis purge du fichier. Ne pas le recoller « pour référence ».

---

## 7. Nommage & UI

**Infra** (machines, runners, réseaux) : univers **Léonard**.

| Rôle | Nom |
|------|-----|
| Prod dédié OVH | `chateau` (`51.79.20.240`) |
| Staging / labo | `basile` (`51.79.73.228`) |
| Maison | `mathurine` |
| Laptop | `raoul` |
| GitLab | `parchemin` |
| Registry | `arsenal` |
| Runner CI | `basile-labo-catapulte` |
| WireGuard | `souterrain` |

**Apps métier** : ID = **nom de l’appli en minuscules, espaces → `-`**. Ce slug **est** le nom du dépôt Git (`pong-ai`) et le chemin GitHub `Erik-42/pong-ai`. FQDN = `https://[id].basillecorp.dev`. Ne pas baptiser l’URL publique avec un nom BD.

User Linux SSH : `leonard` (compte admin, **pas** la persona IA). Persona IA : **Léonard**.

**UI web** (si le projet a une interface) :

- BEM pour le CSS.
- Un composant = un dossier ; le CSS du composant est **dans** ce dossier ; nom de fichier aligné sur le dossier.
- Fonctions UI dans des composants indépendants et réutilisables.

Beaucoup d’apps prod sont filtrées Nginx (VPN WireGuard / `souterrain`). Un HTTP 403 hors tunnel est **normal** pour les apps ops.

---

## 8. Si Kind = `ops` (ce dépôt d’infra)

- Ce n’est **pas** une app métier.
- `origin` peut être GitHub `Erik-42/<dépôt>` ; pousser aussi le remote `gitlab` pour rester aligné.
- CI : quality only (`scripts/54-ops-ci-quality.sh`, `.github/workflows/quality.yml`). **Aucun** job ne déploie sur `chateau` / `basile`.
- Templates app : `stack/infra/cicd-bootstrap/` (copiés par `scripts/48-new-app.sh`).
- Règles Cursor locales : `.cursor/rules/cicd-*.mdc`.

---

## 9. Checklist agent (avant d’avoir fini)

- [ ] `origin` est le self-host (apps) ; pas de push GitHub manuel
- [ ] Pas de secret dans les diffs / le chat
- [ ] CI : quality bloquante ; `deploy_prod` reste `when: manual`
- [ ] Prod non déployée par l’agent
- [ ] UI : BEM + CSS colocalisé si tu as touché le front
- [ ] Nommage Léonard pour tout nouvel élément d’infra

---

## 10. Références (dépôt ops uniquement)

Les apps n’ont pas forcément ces fichiers. S’ils existent (clone ops) :

- `docs/34-mode-emploi-cicd.md` — mode d’emploi humain
- `docs/32-dev-workflow-new-app.md` — new app, Cursor, Vercel
- `docs/36-nommage-leonard.md` — glossaire
- `stack/infra/cicd-bootstrap/templates/gitlab-ci.app.yml` — pipeline canonique
