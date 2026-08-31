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


## About

[![Contributors][contributors-shield]][contributors-url]
[![Forks][forks-shield]][forks-url]
[![Issues][issues-shield]][issues-url]
<br/>

**Pong AI** is a browser-based multiplayer Pong game designed to blend human-vs-human matches with artificial intelligence in a retro interface faithful to the original game.

The project targets a fullstack `Next.js + TypeScript` architecture, with an API backend, user management, real-time matches, and persistent results.

**Highlights**

- **Full game modes**: player vs player, player vs AI, AI vs AI, and auto mode (app vs app).
- **Modular AIs**: multiple selectable behaviors based on difficulty.
- **Modern web approach**: frontend and backend unified in Next.js, **production target** on a dedicated server (Node).
- **Extensible**: foundation ready for global rankings, match history, and statistics.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Getting started

### Installation

```bash
npm install
```

### PostgreSQL (Docker, recommended for dev)

1. Copy environment variables: `cp .env.example .env` (the `.env` file is not versioned).
2. Start the database and apply the schema: **`npm run db:setup`** (recommended), or `npm run db:up` then `npm run db:migrate`. The `db:up` command waits for Postgres to be ready (`--wait` + healthcheck) to avoid **P1001** errors if Prisma starts too early.

PostgreSQL 16: user **`leonard`**, password **`Ellington-42`**, database `pong_ai`, port **5432**.

The `DATABASE_URL` line in `.env.example` matches this container. If port **5432** is already in use on your machine, change `ports` in `docker-compose.yml` (e.g. `5433:5432`) and update `DATABASE_URL`.

Useful commands: `npm run db:down` (stop), `npm run db:logs` (logs). To change the Prisma schema later: `npx prisma migrate dev --name short_description`.

### Run in development

```bash
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000) (or your chosen port, e.g. `3001`).

- `/` — marketing landing page
- `/play` — game menu (former home page)

### Tests

```bash
npm test                 # Vitest (unit + integration if the server responds)
npm run test:unit        # unit tests only
npm run smoke:persistence
BASE_URL=https://pong-ai.basillecorp.dev npm run smoke:prod
```

### In-game controls

- **W / S**: move left paddle
- **Up arrow / Down arrow**: move right paddle
- **Space**: pause / resume

### Game modes

| Mode | Description |
|------|-------------|
| **Player vs Player** | Two human players face off in real time. |
| **Player vs AI** | A human player faces a selected AI. |
| **AI vs AI** | Two AIs compete using the chosen profiles. |
| **Auto Demo** | The app automatically plays a demonstration match. |

### Available AIs

1. **Random AI** (easy) — unpredictable movement.
2. **Chaser AI** (medium) — simply follows the ball.
3. **Predictive AI** (hard) — anticipates trajectory.
4. **Perfect AI** (extreme) — optimized behavior.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Architecture

- **Frontend**: `Next.js` (App Router), React, TypeScript.
- **Backend**: Next.js API routes (same Node process in prod with `next start`).
- **Realtime**: **Pusher** (optional) + **HTTP polling** as fallback. Socket.io is not used. See `docs/api-access.md`.
- **Polish**: Classic/Light themes, sounds/particles, matchmaking, legal pages — see phase 7 in `spec-app/roadmap.md`.
- **Roadmap**: LLM AI, EN i18n, spectators, rematch, best-of-3, tournaments, streaming, game themes/styles, bonuses & effects, progressive difficulty — phase 8 in `spec-app/roadmap.md`.
- **Mobile**: layout + touch controls — phase 9 in `spec-app/roadmap.md`.
- **Data**: Prisma + PostgreSQL (users/matches/scores persistence).
- **Styles**: per-component CSS with BEM convention.
- **AI**: behavior registry on the game engine side.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Deployment

**Basille workflow**: self-hosted GitLab → auto staging → manual prod (`deploy_prod` Play). See [`AGENTS.md`](AGENTS.md) and [`docs/runbook-production.md`](docs/runbook-production.md).

| Env | URL | Host port |
|-----|-----|-----------|
| Staging | https://pong-ai.staging.basillecorp.dev | 8099 |
| Prod | https://pong-ai.basillecorp.dev | 3010 (Docker château) |

- **Origin**: `ssh://git@gitlab.basillecorp.dev:2222/basille/apps/pong-ai.git`
- **CI**: `.gitlab-ci.yml` — lint, `test:ci`, Trivy, Docker image, `scripts/ci-deploy-compose.sh`
- **Smoke**: `BASE_URL=https://pong-ai.basillecorp.dev npm run smoke:prod`

Required variables (`.env` files on the host, not in git): `DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.

**Vercel preview**: demo only possible with Postgres + NextAuth properly configured; **not** the multiplayer target (1 Node process required for live state).

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## License

**Copyright © 2026 Basille_Corp. All rights reserved.**

The source code, graphic assets, documentation, and all **Pong AI** elements are protected by copyright. No open source license is granted.

Except with prior written authorization from the publisher, it is forbidden to:

- copy, modify, or distribute the software or any part of it;
- decompile, disassemble, or attempt to extract the source code;
- use the project for commercial or redistribution purposes.

Viewing the repository grants no usage rights beyond use of the online service as described in the [Terms of Use](https://pong-ai.basillecorp.dev/legal/cgu).

For any licensing or reuse request: [mesen.erik@gmail.com](mailto:mesen.erik@gmail.com) or [contact@pong-ai.basillecorp.dev](mailto:contact@pong-ai.basillecorp.dev).

<p align="right">(<a href="#readme-top">back to top</a>)</p>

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

<p align="right">(<a href="#readme-top">back to top</a>)</p>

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
