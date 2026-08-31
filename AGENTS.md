# AGENTS.md — Pong AI (Basille Corp)

**Obligatoire pour humains et agents IA.**  
Instruction explicite de l’utilisateur pour la session > ce fichier > habitudes de l’agent.

---

## 0. Identité du projet

| Champ | Valeur |
|-------|--------|
| **Kind** | `app` |
| **Nom de l’appli** | Pong AI |
| **Dépôt** | `pong-ai` |
| **Groupe GitLab** | `basille/apps` |
| **Origin Git** | `ssh://git@gitlab.basillecorp.dev:2222/basille/apps/pong-ai.git` |
| **Miroir GitHub** | `Erik-42/pong-ai` |
| **Staging** | `https://pong-ai.staging.basillecorp.dev` (port hôte **8099**) |
| **Prod** | `https://pong-ai.basillecorp.dev` (port hôte **3010**, Docker château) |

---

## 1. Flux CI/CD

```text
Dev (Cursor) → git push origin (GitLab self-host)
    ├─ mirror → GitHub Erik-42/pong-ai
    ├─ mirror → GitLab.com basille-corp-backup/pong-ai
    └─ CI GitLab
         quality (lint, test:ci, Trivy FS)     bloquant
         build image Next.js + Trivy image     bloquant (staging / main / v*)
         deploy_staging                        AUTO (branche staging)
         deploy_prod                           MANUEL — Play uniquement
```

- **Ne pas** déployer la prod depuis l’agent (job `deploy_prod` = bouton Play).
- **Ne pas** pousser uniquement vers GitHub en contournant le self-host.
- Branche de travail Cursor : **`dev`** (puis MR vers **`staging`**).

---

## 2. Stack déploiement

| Env | Machine | Chemin app | Conteneurs |
|-----|---------|------------|------------|
| Staging | basile | `/opt/basille/apps/pong-ai-staging` | `pong-ai-staging` + `pong-ai-staging-db` |
| Prod | château | `/opt/basille/apps/pong-ai` | `basille-pong-ai` + `basille-pong-ai-db` |

Fichiers **hors git** sur l’hôte : `.env`, `.env.postgres` (voir `deploy/env.production.example`).

Pipeline : image `registry.basillecorp.dev/basille/apps/pong-ai:<sha>` → `deploy/docker-compose.yml` via `scripts/ci-deploy-compose.sh`.

---

## 3. Travail quotidien

1. `git fetch origin && git switch dev`
2. Coder, `npm run lint`, `npm run test:ci`
3. Commit si demandé → `git push origin dev`
4. MR GitLab **dev → staging** → pipeline vert → test staging
5. MR **staging → main** → tag `vX.Y.Z` → **Play** `deploy_prod`

---

## 4. Secrets

Interdit dans git / chat : tokens, mots de passe, clés privées.  
Variables groupe `basille` : `SSH_PRIVATE_KEY_PROD`, registry CI, etc.

---

## 5. Références

- `docs/runbook-production.md`
- `docs/34-mode-emploi-cicd.md` (dépôt ops)
- `.gitlab-ci.yml`
