# Skeleton app Basille

Copié par `scripts/48-new-app.sh`. Pipeline : lint → test → Trivy FS → build → Trivy image → staging auto → prod manuelle.

- Staging : `https://<id>.staging.basillecorp.dev`
- Prod : tag `vX.Y.Z` puis job **Play** `deploy_prod` (vhost Nginx **en premier**, puis conteneur)
- Reste manuel : **DNS** (`A <id>.basillecorp.dev` → château, `A <id>.staging.basillecorp.dev` → basile)
- `origin` = GitLab self-host uniquement
- Agents : suivre **`AGENTS.md`** (flux, secrets, prod manuelle)
