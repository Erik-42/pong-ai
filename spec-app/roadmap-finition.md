# Roadmap de finition — Pong AI

**Objectif** : livrer un produit jouable de bout en bout en production sur `https://pong-ai.basillecorp.dev`  
**État actuel** : Phases 0–7 livrées. Phase 6 validée (DNS VPS + smoke HTTPS OK, 6 août 2026). Phase 8 = backlog évolutions.  
**Dernière mise à jour** : 8 août 2026

---

## Critères de « projet terminé »

Un utilisateur peut :

1. Créer un compte et se connecter
2. Jouer **PvIA / IAvIA / démo** avec état serveur cohérent
3. Jouer **PvP en ligne** (2 navigateurs, même match)
4. Voir résultat, historique et leaderboard après redémarrage serveur
5. Accéder à l’app en HTTPS sur le domaine de prod, smoke-testée

---

## Vue d’ensemble

| Phase | Nom | Priorité | Estimation | Dépend de |
|-------|-----|----------|------------|-----------|
| **0** | Correctifs sync (Pusher + fallback) ✅ | Critique | 0,5–1 j | — |
| **1** | PvP en ligne (lobby + join) ✅ | Critique | 2–3 j | Phase 0 |
| **2** | UX match & post-match ✅ | Haute | 1–2 j | Phase 1 |
| **3** | Sécurité & nettoyage ✅ | Haute | 1 j | Phase 1 |
| **4** | Persistance validée ✅ | Moyenne | 0,5–1 j | Phase 1 |
| **5** | Qualité (tests) ✅ | Moyenne | 1–2 j | Phases 0–1 |
| **6** | Déploiement production ✅ | Haute | 1–2 j | Phases 0–5 |
| **7** | Polish optionnel ✅ | Basse | backlog | Après MVP |
| **8** | Évolutions post-MVP | Backlog | à prioriser | Après phase 7 |
| **9** | Mobile (layout + contrôles) | Haute | 2–4 j | Après MVP / polish jeu |

**Total MVP livrable (phases 0→6)** : environ **7–12 jours** de travail concentré.  
**Post-MVP (phase 8)** : idées produit à prioriser (i18n, spectateurs, séries, tournois, IA LLM, streaming).  
**Mobile (phase 9)** : mise en page smartphone + contrôles tactiles dédiés.

---

## Phase 0 — Correctifs sync temps réel *(critique)*

Sans ça, Pusher configuré peut bloquer le canvas sur « Chargement… ».

### Livrables
- [x] Dans `useLiveMatch` : `channel.bind('state:update', …)` sur l’événement publié par le serveur
- [x] Fetch initial `GET /api/games/[id]` même si Pusher est actif (snapshot au mount)
- [x] Garder le **polling ~120 ms** comme filet si Pusher absent ou déconnecté
- [x] Message d’erreur clair si ni Pusher ni API ne répondent
- [x] Vérifier que `broadcastMatchUpdate` et le nom d’événement client sont alignés (`lib/realtime/match-channel.ts`)

### Fichiers
- `components/PongGame/useLiveMatch.ts`
- `lib/realtime/match-channel.ts`
- `lib/realtime/pusher-client.ts`
- `lib/server/realtime/pusher-server.ts`

### Définition de terminé
- [x] Avec et sans variables Pusher, une partie créée via le menu affiche et met à jour le canvas.
- [x] Les inputs clavier mettent à jour l’état serveur visible à l’écran.

---

## Phase 1 — PvP en ligne *(critique)*

Le backend sait déjà `join` un siège libre ; il manque le parcours UI + validation 2 clients.

### Livrables
- [x] Lobby / liste des parties ouvertes (`GET /api/games?openLobbies=1` + `lobbies[]`)
- [x] Action **Créer** (hôte, côté gauche, statut `waiting`)
- [x] Action **Rejoindre** (adversaire, `PUT` join côté droit → `playing`)
- [x] Partage simple : copier l’ID / lien `?gameId=…` (lobby + écran d’attente)
- [x] Les deux clients s’abonnent au même match et rendent le même état
- [x] Inputs croisés visibles (gauche ↔ droite)
- [x] Fin de partie + persist pour les deux joueurs (idempotent)

### Fichiers
- `components/Lobby/Lobby.tsx` + `Lobby.css`
- `components/GameSelector/GameSelector.tsx`
- `components/PongGame/PongGame.tsx`
- `app/api/games/route.ts` / `[id]/route.ts`
- `lib/server/games/game-service.ts`

### Définition de terminé
- [x] Deux navigateurs (deux comptes) jouent la même partie en quasi temps réel.
- [x] Scores et vainqueur cohérents des deux côtés.

---

## Phase 2 — UX match & post-match *(haute)*

### Livrables
- [x] Écran / composant **Résultat** dédié (scores, vainqueur, durée, CTA)
- [x] Flux clair : menu → lobby → match → résultat → menu / rejouer
- [x] États UI : chargement, attente adversaire, erreur réseau, déconnexion
- [x] Overlay canvas allégé une fois l’écran résultat en place
- [x] BEM + CSS local au dossier du composant (`components/MatchResult/`, `components/MatchStatus/`)

### Définition de terminé
- [x] Aucune rupture de navigation après une partie (PvP ou PvIA).
- [x] L’utilisateur comprend toujours où il est et quoi faire ensuite.

---

## Phase 3 — Sécurité & nettoyage *(haute)*

### Livrables
- [x] Inventaire des routes API (`docs/api-access.md`)
- [x] Protéger `DELETE` / `finish` (participants) ; lobbies auth ; plus de dump `liveMatches` ; user sans `passwordHash`
- [x] Middleware NextAuth léger (`/login`, `/register` → `/` si connecté ; `/` reste public)
- [x] Retirer **Socket.io** ; realtime = Pusher + polling (documenté)
- [x] Fallback physique locale retiré ; `gameId` obligatoire dans `PongGame`

### Fichiers
- `app/api/games/**`, `app/api/ai/stats/route.ts`
- `lib/server/games/game-service.ts`
- `middleware.ts`, `package.json`
- `components/PongGame/PongGame.tsx`, `docs/api-access.md`

### Définition de terminé
- [x] Les actions non authentifiées / non autorisées sont refusées de façon prévisible.
- [x] Une seule stratégie realtime documentée.

---

## Phase 4 — Persistance validée *(moyenne)*

### Livrables
- [x] `npm run db:setup` / Postgres healthy + partie de bout en bout
- [x] Historique (`/api/results`) et leaderboard après redémarrage Node
- [x] Stats IA (`/api/ai/stats`) avec matchs IAvIA (seed + agrégat)
- [x] Jeu de données de smoke : `npm run smoke:persistence` (`docs/smoke-persistence.md`)

### Définition de terminé
- [x] Les scores survivent à un redémarrage complet (Next).
- [x] Le classement reflète les matchs joués (smoke + relecture Prisma).

---

## Phase 5 — Qualité / tests *(moyenne)*

### Livrables
- [x] Runner **Vitest** (`vitest.config.ts`)
- [x] Tests unitaires : moteur, IA, schémas Zod (`tests/unit/`)
- [x] Tests d’intégration API : register → login → create → input → finish (`tests/integration/`)
- [x] Scripts `npm test` / `npm run test:unit` / `npm run test:watch`
- [x] Checklist alignée (`spec-app/Checklist de Test.md`)

### Définition de terminé
- [x] CI locale : `lint` + `test` + `build` passent (19 tests OK).
- [x] Régressions moteur / auth / zod couvertes.

---

## Phase 6 — Déploiement production *(haute)* ✅

### Livrables
- [x] Doc Easy-Novels remplacée / pointée vers le runbook pong-ai (`docs/wiki.md`, `docs/deployment-checklist-vps-electron.md`)
- [x] Runbook : [`docs/runbook-production.md`](../docs/runbook-production.md) + templates `deploy/`
- [x] Variables prod documentées (`.env.example`, `deploy/env.production.example`)
- [x] Script smoke : `npm run smoke:prod` (`docs/smoke-prod.md`)
- [x] `README.md` : lien runbook + état déploiement
- [x] **Cutover VPS** : DNS `pong-ai.basillecorp.dev` → `51.79.73.228` (Nginx + TLS + PM2 port 3010)
- [x] Smoke HTTPS vert sur le domaine (`BASE_URL=https://pong-ai.basillecorp.dev npm run smoke:prod` → `SMOKE_PROD_OK`, 6 août 2026)
- [x] PvP join API validé en prod (2 comptes : create lobby + join → `playing`) ; parcours UI 2 navigateurs recommandé en smoke manuel

### Définition de terminé
- [x] Artefacts déploiement + smoke prêts ; validation locale `build` + `start` + smoke.
- [x] Domaine public stable après bascule DNS / env (action ops).

---

## Phase 7 — Polish optionnel *(backlog)* ✅

- [x] Redis / store partagé : **documenté** (`docs/redis-store.md`) — mémoire + 1 process reste le défaut
- [x] Interpolation / prédiction client : déjà dans `PongGame` (`smoothLiveState`) — conservé
- [x] Matchmaking automatique : file `/api/matchmaking` + bouton lobby
- [x] Sons / particules rétro : Web Audio + bursts canvas (toggle Sons ON/OFF)
- [x] Thèmes charte : Classic / Light (`ThemeToggle`, `data-theme`)
- [x] Pages légales branchées : `/legal/cgu`, `/legal/confidentialite` + footer
- [x] Preview Vercel documentée : `docs/vercel-preview.md`

---

## Phase 8 — Évolutions post-MVP *(backlog)*

Idées produit au-delà du MVP livré. À prioriser au cas par cas (pas d’ordre figé).

### IA & contenu
- [ ] Brancher des IA externes (LLM / agents) : ChatGPT, Gemini, DeepSeek, etc. (API + personas / niveaux, quotas, coûts)
- [ ] Version anglaise de l’interface (i18n FR/EN, sélecteur de langue, pages légales traduites)

### Spectateurs & défis
- [ ] Regarder les parties des autres (mode spectateur live, liste des matchs en cours)
- [ ] Défier / prendre le vainqueur d’une partie (file « roi de la colline » : le gagnant reste, le suivant prend sa place)
- [ ] Demander la revanche à son adversaire (invite post-match acceptée / refusée)

### Formats compétitifs
- [ ] Séries en trois matchs (best-of-3 : score de série, pause entre matchs, vainqueur de série)
- [ ] Organiser des tournois (brackets, inscription, progression, podium)

### Streaming
- [ ] Diffuser sur Twitch et d’autres plateformes de streaming (overlay / intégration OBS, clés API, branding match)

### Personnalisation & gameplay
- [ ] Changer le thème et le style du jeu (skins terrain / raquettes / balle, palettes rétro, styles au-delà de Classic / Light UI)
- [ ] Bonus et effets spéciaux en partie (power-ups : accélération, taille raquette, multi-balles, ralentissement, etc. — spawn, durée, sync serveur)

### Conformité & consentement
- [ ] Modale cookies : demander l’avis / le consentement de l’utilisateur (accepter / refuser / personnaliser), mémoriser le choix, lien vers la politique de confidentialité

---

## Phase 9 — Mobile : mise en page et contrôles *(priorité haute)*

Rendre le jeu réellement jouable sur smartphone (pas seulement « responsive par accident »).

### Mise en page mobile
- [ ] Layout dédié mobile (menu, lobby, partie, résultat, auth)
- [ ] CRT / canvas adaptés aux petits viewports (safe area, portrait / paysage)
- [ ] Boutons et zones tactiles ≥ 44px, sans chevauchement
- [ ] Validation iOS Safari + Android Chrome

### Contrôles mobile (spécifiques tactile)
- [ ] Boutons on-screen haut / bas pour la raquette (et pause si besoin)
- [ ] Contrôle tactile direct : glisser / suivre le doigt pour déplacer la raquette
- [ ] 1 doigt = joueur local ; bloquer le scroll pendant le match
- [ ] Feedback pressed/active des touches, cohérent avec le look CRT
- [ ] Pas de conflit avec le clavier desktop (W/S, flèches, espace inchangés)

### Critère de terminé
- [ ] Une partie PvIA / démo jouable entièrement au doigt
- [ ] Layout stable pendant le match (pas de zoom / jitter)
- [ ] Aucune régression des contrôles clavier desktop

### Définition de terminé (par item)
Chaque case cochée doit avoir : parcours UI jouable, API / persistance si besoin, et smoke manuel documenté.

---

## Ordre d’exécution recommandé

```text
0 Sync fix  →  1 PvP lobby  →  2 UX résultat  →  3 Sécu/clean
                                        ↘
                              4 Persist  →  5 Tests  →  6 Prod  →  7 Polish
                                                                    ↓
                                                              8 Évolutions
```

Ne pas démarrer le polish (phase 7) avant la phase 6.  
La phase 8 est optionnelle et se découpe en tickets indépendants.

---

## Risques & décisions

| Risque | Impact | Mitigation |
|--------|--------|------------|
| Pusher mal configuré en prod | PvP cassé | Polling fallback toujours actif |
| Store match en mémoire + multi-instances | États divergents | 1 process Node en MVP, ou Redis plus tard |
| Doc `docs/` hors sujet (Easy-Novels) | Confusion déploiement | Nouveau runbook dédié pong-ai |
| Roadmap historique (`roadmap.md`) obsolète | Mauvaises priorités | Ce fichier = source de vérité finition + phase 8 |

**Décision MVP** : rester sur **Pusher + polling fallback**, un seul process Node, Postgres externe. Pas de Socket.io.

---

## Suivi

Cocher les cases au fur et à mesure. Après chaque phase, mettre à jour :

1. Ce fichier (`roadmap-finition.md`)
2. `spec-app/Checklist de Test.md`
3. `README.md` si le parcours utilisateur change

Référence historique (état intermédiaire) : `spec-app/roadmap.md` — ne plus l’utiliser comme plan de finition.
