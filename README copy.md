<a name="readme-top"></a>

<br />
<!-- PROJECT LOGO -->
<br />
<div align="center">
  <h1>Pong-AI</h1>
  <h4>Version 1.0.0</h4>
  <a href="https://github.com/Erik-42">
    <img src="assets/img/hero-banner-pong-ai.png" alt="Pong-AI" width="400">
  </a>
</div>


## À propos

[![Contributors][contributors-shield]][contributors-url]
[![Forks][forks-shield]][forks-url]
[![Issues][issues-shield]][issues-url]
<br/>

**Pong AI** est un jeu de Pong multijoueur jouable dans le navigateur, pensé pour mélanger affrontements humains et intelligence artificielle dans une interface rétro fidèle au jeu original.

Le projet vise une architecture fullstack `Next.js + TypeScript`, avec backend API, gestion des utilisateurs, parties temps réel, et persistance des résultats.

**Points forts**

- **Modes complets** : joueur vs joueur, joueur vs IA, IA vs IA et mode auto (application vs application).
- **IA modulaires** : plusieurs comportements sélectionnables selon la difficulté.
- **Approche web moderne** : frontend et backend unifiés dans Next.js, **cible production** sur serveur dédié (Node).
- **Évolutif** : base prête pour classement global, historique des matchs et statistiques.

<p align="right">(<a href="#readme-top">retour en haut</a>)</p>

## Mode d’emploi

### Installation

```bash
npm install
```

### PostgreSQL (Docker, recommandé pour le dev)

1. Copier les variables d’environnement : `cp .env.example .env` (le fichier `.env` n’est pas versionné).
2. Démarrer la base et appliquer le schéma : **`npm run db:setup`** (recommandé), ou bien `npm run db:up` puis `npm run db:migrate`. La commande `db:up` attend que Postgres soit prêt (`--wait` + healthcheck) pour éviter l’erreur **P1001** si Prisma se lance trop tôt.

PostgreSQL 16 : utilisateur **`leonard`**, mot de passe **`Ellington-42`**, base `pong_ai`, port **5432**.

La ligne `DATABASE_URL` dans `.env.example` correspond à ce conteneur. Si le port **5432** est déjà pris sur ta machine, change `ports` dans `docker-compose.yml` (ex. `5433:5432`) et adapte `DATABASE_URL`.

Commandes utiles : `npm run db:down` (arrêt), `npm run db:logs` (logs). Pour modifier le schéma Prisma ensuite : `npx prisma migrate dev --name description_courte`.

### Lancer en développement

```bash
npm run dev
```

Puis ouvrir [http://localhost:3000](http://localhost:3000) (ou le port choisi, ex. `3001`).

- `/` — page d’accueil marketing (landing)
- `/play` — menu de jeu (ancien accueil)

### Tests

```bash
npm test                 # Vitest (unitaires + intégration si le serveur répond)
npm run test:unit        # unitaires seuls
npm run smoke:persistence
BASE_URL=https://pong-ai.basillecorp.dev npm run smoke:prod
```

### Contrôles en partie

- **W / S** : déplacement raquette gauche
- **Flèche haut / Flèche bas** : déplacement raquette droite
- **Espace** : pause / reprise

### Modes de jeu

| Mode | Description |
|------|-------------|
| **Joueur vs Joueur** | Deux joueurs humains s’affrontent en direct. |
| **Joueur vs IA** | Un joueur humain affronte une IA sélectionnée. |
| **IA vs IA** | Deux IA s’affrontent selon les profils choisis. |
| **Démo Auto** | L’application joue automatiquement une partie de démonstration. |

### IA disponibles

1. **IA Aléatoire** (facile) - déplacements imprévisibles.
2. **IA Poursuivante** (moyen) - suit la balle de manière simple.
3. **IA Prédictive** (difficile) - anticipe la trajectoire.
4. **IA Parfaite** (extrême) - comportement optimisé.

<p align="right">(<a href="#readme-top">retour en haut</a>)</p>

## Architecture

- **Frontend** : `Next.js` (App Router), React, TypeScript.
- **Backend** : API routes Next.js (même processus Node en prod avec `next start`).
- **Realtime** : **Pusher** (optionnel) + **polling HTTP** en filet. Socket.io n’est pas utilisé. Voir `docs/api-access.md`.
- **Polish** : thèmes Classic/Light, sons/particules, matchmaking, pages légales — voir phase 7 dans `spec-app/roadmap.md`.
- **Évolutions** : IA LLM, i18n EN, spectateurs, revanche, best-of-3, tournois, streaming, thèmes/styles de jeu, bonus & effets, difficulté progressive — phase 8 dans `spec-app/roadmap.md`.
- **Mobile** : layout + contrôles tactiles — phase 9 dans `spec-app/roadmap.md`.
- **Données** : Prisma + PostgreSQL (persistences utilisateurs/matchs/scores).
- **Styles** : CSS par composant avec convention BEM.
- **IA** : registre de comportements IA côté moteur de jeu.

<p align="right">(<a href="#readme-top">retour en haut</a>)</p>

## Déploiement

**Flux Basille** : GitLab self-host → staging auto → prod manuelle (`deploy_prod` Play). Voir [`AGENTS.md`](AGENTS.md) et [`docs/runbook-production.md`](docs/runbook-production.md).

| Env | URL | Port hôte |
|-----|-----|-----------|
| Staging | https://pong-ai.staging.basillecorp.dev | 8099 |
| Prod | https://pong-ai.basillecorp.dev | 3010 (château Docker) |

- **Origin** : `ssh://git@gitlab.basillecorp.dev:2222/basille/apps/pong-ai.git`
- **CI** : `.gitlab-ci.yml` — lint, `test:ci`, Trivy, image Docker, `scripts/ci-deploy-compose.sh`
- **Smoke** : `BASE_URL=https://pong-ai.basillecorp.dev npm run smoke:prod`

Variables obligatoires (fichiers `.env` sur l’hôte, hors git) : `DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.

**Preview Vercel** : démo possible uniquement avec Postgres + NextAuth correctement configurés ; **pas** la cible multijoueur (1 process Node requis pour l’état live).

<p align="right">(<a href="#readme-top">retour en haut</a>)</p>

## Licence

**Copyright © 2026 Basille_Corp. Tous droits réservés.**

Le code source, les assets graphiques, la documentation et l’ensemble des éléments de **Pong AI** sont protégés par le droit d’auteur. Aucune licence open source n’est accordée.

Sauf autorisation écrite préalable de l’éditeur, il est interdit de :

- copier, modifier ou distribuer le logiciel ou une partie de celui-ci ;
- décompiler, désassembler ou tenter d’extraire le code source ;
- utiliser le projet à des fins commerciales ou de redistribution.

La consultation du dépôt ne confère aucun droit d’usage au-delà de l’utilisation du service en ligne tel que décrit dans les [CGU](https://pong-ai.basillecorp.dev/legal/cgu).

Pour toute demande de licence ou de réutilisation : [mesen.erik@gmail.com](mailto:mesen.erik@gmail.com) ou [contact@pong-ai.basillecorp.dev](mailto:contact@pong-ai.basillecorp.dev).

<p align="right">(<a href="#readme-top">retour en haut</a>)</p>

## Contact

<div align="center">

[![GitHub followers][github followers-shield]][github followers-url]
[![Stars][stars-shield]][stars-url]
[![Repositories][github repo-shield]][github repo-url]

[![wakatime](https://wakatime.com/badge/user/f84d00d8-fee3-4ca3-803d-3daa3c7053a5.svg)](https://wakatime.com/@f84d00d8-fee3-4ca3-803d-3daa3c7053a5)

[![Github Badge][github badge-shield]][github badge-url]
[![LinkedIn][linkedin-shield]][linkedin-url]

[https://buymeacoffee.com/meseneriko](https://buymeacoffee.com/meseneriko)

<a href="https://buymeacoffee.com/meseneriko">
    <img src="./assets/img/bmc_qr.png" alt="Buy My Coffee" width="20%" style="background-color:grey">
</a>  
<p></p>
<p></p>
<a href = 'https://basillecorp.dev'> <img width = '32px' align= 'center' src="./assets/logos/corp/logo-basille_corp.svg"/> basillecorp.dev</a>

mesen.erik@gmail.com

</div>

<p align="right">(<a href="#readme-top">retour en haut</a>)</p>

<!-- MARKDOWN LINKS & IMAGES -->

[wakatime-shield]: https://wakatime.com/badge/user/f84d00d8-fee3-4ca3-803d-3daa3c7053a5.svg
[wakatime-url]: https://wakatime.com/@f84d00d8-fee3-4ca3-803d-3daa3c7053a5
[github badge-shield]: https://img.shields.io/badge/Github-Erik--42-155?style=for-the-badge&logo=github
[github badge-url]: https://github.com/Erik-42
[github repo-shield]: https://img.shields.io/badge/dynamic/json?color=blue&label=Repositories&query=$.public_repos&url=https://api.github.com/users/Erik-42&style=flat&logo=github
[github repo-url]: https://github.com/Erik-42?tab=repositories
[github followers-shield]: https://img.shields.io/github/followers/Erik-42
[github followers-url]: https://github.com/followers/Erik-42
[contributors-shield]: https://img.shields.io/github/contributors/Erik-42/pong-ai
[contributors-url]: https://github.com/Erik-42/pong-ai/graphs/contributors
[forks-shield]: https://img.shields.io/github/forks/Erik-42/pong-ai
[forks-url]: https://github.com/Erik-42/pong-ai/forks
[issues-shield]: https://img.shields.io/github/issues-raw/Erik-42/pong-ai
[issues-url]: https://github.com/Erik-42/pong-ai/issues
[stars-shield]: https://img.shields.io/github/stars/Erik-42?style=flat
[stars-url]: https://github.com/Erik-42
[linkedin-shield]: https://img.shields.io/badge/-LinkedIn-black.svg?style=for-the-badge&logo=linkedin&colorB=555
[linkedin-url]: https://www.linkedin.com/in/erik-mesen/