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

Puis ouvrir [http://localhost:3000](http://localhost:3000).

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
- **Realtime** : WebSocket ou service managé (ex. Pusher) pour synchroniser les parties — le déploiement **prod** sur VPS permet un serveur long-running adapté au multijoueur.
- **Données** : Prisma + PostgreSQL (persistences utilisateurs/matchs/scores).
- **Styles** : CSS par composant avec convention BEM.
- **IA** : registre de comportements IA côté moteur de jeu.

<p align="right">(<a href="#readme-top">retour en haut</a>)</p>

## Déploiement

**Objectif principal** : production sur **serveur dédié** (VPS / cloud) avec Node en exécution continue.

- **Domaine de production** : [https://pong-ai.basillecorp.dev](https://pong-ai.basillecorp.dev)
- **Commande type** : `npm run build && npm run start` (souvent derrière un reverse proxy HTTPS, avec PM2/systemd ou Docker selon ton infra).

**Test / preview (optionnel)** : un déploiement sur Vercel ou équivalent peut servir de démo rapide ; ce n’est **pas** la cible d’architecture du jeu multijoueur.

Variables d’environnement attendues (selon les modules activés) :

- `DATABASE_URL`
- `NEXTAUTH_SECRET`
- `PUSHER_APP_ID`
- `PUSHER_KEY`
- `PUSHER_SECRET`
- `PUSHER_CLUSTER`
- `NEXT_PUBLIC_PUSHER_KEY`
- `NEXT_PUBLIC_PUSHER_CLUSTER`

### Bonnes pratiques (prod)

- Garder la logique métier dans `lib/server` (moteur, auth, DB) pour rester testable et portable.
- Centraliser la configuration via variables d’environnement.
- PostgreSQL externe et sauvegardes pour les comptes et l’historique des matchs.
- Temps réel : WebSocket sur le même serveur ou bus externe (Pusher, etc.) selon ton choix.

```bash
npm run build && npm run start
```

<p align="right">(<a href="#readme-top">retour en haut</a>)</p>

## Licence

Ce projet est distribué sous licence GNU GPL v3 (voir `LICENSE.txt` si présent).

<p align="right">(<a href="#readme-top">retour en haut</a>)</p>

## Contact

<div align="center">

[![GitHub followers][github followers-shield]][github followers-url]
[![Stargazers][stars-shield]][stars-url]
[![GitHub repo][github repo-shield]][github repo-url]
[![wakatime](https://wakatime.com/badge/user/f84d00d8-fee3-4ca3-803d-3daa3c7053a5.svg)](https://wakatime.com/@f84d00d8-fee3-4ca3-803d-3daa3c7053a5)

[![Github Badge][github badge-shield]][github badge-url]
[![LinkedIn][linkedin-shield]][linkedin-url]

[https://buymeacoffee.com/meseneriko](https://buymeacoffee.com/meseneriko)

<a href="https://buymeacoffee.com/meseneriko">
    <img src="./assets/img/bmc_qr.png" alt="Buy My Coffee" width="20%" style="background-color:grey">
</a>  
<p></p>
<p></p>
<a href = 'https://basillecorp.dev'> <img width = '32px' align= 'center' src="https://raw.githubusercontent.com/rahulbanerjee26/githubAboutMeGenerator/main/icons/portfolio.png"/> basillecorp.dev</a>

mesen.erik@gmail.com

</div>

<p align="right">(<a href="#readme-top">retour en haut</a>)</p>

<!-- MARKDOWN LINKS & IMAGES -->

[wakatime-shield]: https://wakatime.com/badge/user/f84d00d8-fee3-4ca3-803d-3daa3c7053a5.svg
[wakatime-url]: https://wakatime.com/@f84d00d8-fee3-4ca3-803d-3daa3c7053a5
[github badge-shield]: https://img.shields.io/badge/Github-Erik--42-155?style=for-the-badge&logo=github
[github badge-url]: https://github.com/Erik-42
[github repo-shield]: https://img.shields.io/badge/Repositories--blue
[github repo-url]: https://github.com/Erik-124/Erik-42?tab=repositories
[github followers-shield]: https://img.shields.io/github/followers/Erik-42
[github followers-url]: https://github.com/followers/Erik-42
[contributors-shield]: https://img.shields.io/github/contributors/Erik-42/pong-ai
[contributors-url]: https://github.com/Erik-42/pong-ai/graphs/contributors
[forks-shield]: https://img.shields.io/github/forks/Erik-42/pong-ai
[forks-url]: https://github.com/Erik-42/pong-ai/forks
[issues-shield]: https://img.shields.io/github/issues-raw/Erik-42/pong-ai
[issues-url]: https://github.com/Erik-42/pong-ai/issues
[stars-shield]: https://img.shields.io/github/stars/Erik-42/pong-ai
[stars-url]: https://github.com/Erik-42?tab=stars
[linkedin-shield]: https://img.shields.io/badge/-LinkedIn-black.svg?style=for-the-badge&logo=linkedin&colorB=555
[linkedin-url]: https://www.linkedin.com/in/erik-mesen/