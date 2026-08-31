# Roadmap — Pong AI

**Objectif** : Pong web multijoueur temps réel (comptes, classement, historique, modes IA, rendu rétro), jouable de bout en bout sur `https://pong-ai.basillecorp.dev`.

**État actuel** : Phases 0–7 livrées. Phase 6 validée (DNS VPS + smoke HTTPS OK, 6 août 2026). Phase 8 = backlog évolutions. Phase 9 = mobile (partiellement avancée : boutons tactiles haut/bas).  
**Dernière mise à jour** : 31 août 2026  
**Fichier unique** : ce document est la **seule** source de vérité roadmap du projet.

---

## Critères de « projet terminé »

Un utilisateur peut :

1. Créer un compte et se connecter
2. Jouer **PvIA / IAvIA / démo** avec état serveur cohérent
3. Jouer **PvP en ligne** (2 navigateurs, même match)
4. Voir résultat, historique et leaderboard après redémarrage serveur
5. Accéder à l’app en HTTPS sur le domaine de prod, smoke-testée
6. (Cible) Jouer confortablement sur **mobile** (layout + contrôles tactiles)

---

## Contraintes techniques

- [x] Frontend + backend : `Next.js` + `TypeScript`
- [x] Temps réel : **Pusher + polling HTTP** (fallback) — pas de Socket.io
- [x] Base de données : PostgreSQL + `Prisma`
- [x] Authentification : Auth.js / NextAuth (credentials)
- [x] Production : serveur dédié (Node, PM2, Nginx, TLS), `npm run build && next start`
- [x] Convention UI : BEM + composants réutilisables + CSS local au composant
- [x] Domaine prod : `https://pong-ai.basillecorp.dev`
- [x] Code portable (pas de dépendance obligatoire à un hébergeur précis)
- [x] Preview Vercel : optionnel / démo uniquement (`docs/vercel-preview.md`)

---

## Vue d’ensemble

| Phase | Nom | Priorité | Statut | Dépend de |
|-------|-----|----------|--------|-----------|
| **0** | Correctifs sync (Pusher + fallback) | Critique | ✅ | — |
| **1** | PvP en ligne (lobby + join) | Critique | ✅ | Phase 0 |
| **2** | UX match & post-match | Haute | ✅ | Phase 1 |
| **3** | Sécurité & nettoyage | Haute | ✅ | Phase 1 |
| **4** | Persistance validée | Moyenne | ✅ | Phase 1 |
| **5** | Qualité (tests) | Moyenne | ✅ | Phases 0–1 |
| **6** | Déploiement production | Haute | ✅ | Phases 0–5 |
| **7** | Polish optionnel | Basse | ✅ | Après MVP |
| **8** | Évolutions post-MVP | Backlog | ⏳ | Après phase 7 |
| **9** | Mobile (layout + contrôles) | Haute | ⏳ | Après MVP / polish jeu |

**MVP (phases 0→6)** : livré et smoké en prod.  
**Suite** : phase 9 (mobile) en priorité haute ; phase 8 au cas par cas.

---

## Phase 0 — Correctifs sync temps réel *(critique)* ✅

Sans ça, Pusher configuré peut bloquer le canvas sur « Chargement… ».

### Livrables
- [x] Dans `useLiveMatch` : `channel.bind('state:update', …)` sur l’événement publié par le serveur
- [x] Fetch initial `GET /api/games/[id]` même si Pusher est actif (snapshot au mount)
- [x] Garder le **polling** comme filet si Pusher absent ou déconnecté
- [x] Message d’erreur clair si ni Pusher ni API ne répondent
- [x] Vérifier que `broadcastMatchUpdate` et le nom d’événement client sont alignés (`lib/realtime/match-channel.ts`)

### Définition de terminé
- [x] Avec et sans variables Pusher, une partie créée via le menu affiche et met à jour le canvas.
- [x] Les inputs clavier mettent à jour l’état serveur visible à l’écran.

---

## Phase 1 — PvP en ligne *(critique)* ✅

### Livrables
- [x] Lobby / liste des parties ouvertes (`GET /api/games?openLobbies=1` + `lobbies[]`)
- [x] Action **Créer** (hôte, statut `waiting`)
- [x] Action **Rejoindre** (adversaire, `PUT` join → `playing`)
- [x] Partage simple : copier l’ID / lien `?gameId=…`
- [x] Les deux clients s’abonnent au même match et rendent le même état
- [x] Inputs croisés visibles (gauche ↔ droite)
- [x] Fin de partie + persist pour les deux joueurs (idempotent)

### Définition de terminé
- [x] Deux navigateurs (deux comptes) jouent la même partie en quasi temps réel.
- [x] Scores et vainqueur cohérents des deux côtés.

---

## Phase 2 — UX match & post-match *(haute)* ✅

### Livrables
- [x] Écran / composant **Résultat** dédié (scores, vainqueur, durée, CTA)
- [x] Flux clair : menu → lobby → match → résultat → menu / rejouer
- [x] États UI : chargement, attente adversaire, erreur réseau, déconnexion
- [x] Confirmation avant quitter une partie en cours (Annuler / OK)
- [x] BEM + CSS local (`MatchResult`, `MatchStatus`, `ConfirmDialog`, …)

### Définition de terminé
- [x] Aucune rupture de navigation après une partie (PvP ou PvIA).
- [x] L’utilisateur comprend toujours où il est et quoi faire ensuite.

---

## Phase 3 — Sécurité & nettoyage *(haute)* ✅

### Livrables
- [x] Inventaire des routes API (`docs/api-access.md`)
- [x] Protéger `DELETE` / `finish` (participants) ; lobbies auth ; user sans `passwordHash`
- [x] Middleware NextAuth léger
- [x] Retirer **Socket.io** ; realtime = Pusher + polling (documenté)
- [x] Fallback physique locale retiré ; `gameId` obligatoire dans `PongGame`

### Définition de terminé
- [x] Les actions non authentifiées / non autorisées sont refusées de façon prévisible.
- [x] Une seule stratégie realtime documentée.

---

## Phase 4 — Persistance validée *(moyenne)* ✅

### Livrables
- [x] `npm run db:setup` / Postgres healthy + partie de bout en bout
- [x] Historique (`/api/results`) et leaderboard après redémarrage Node
- [x] Stats IA (`/api/ai/stats`) avec matchs IAvIA
- [x] Jeu de données de smoke : `npm run smoke:persistence` (`docs/smoke-persistence.md`)

### Définition de terminé
- [x] Les scores survivent à un redémarrage complet (Next).
- [x] Le classement reflète les matchs joués (smoke + relecture Prisma).

---

## Phase 5 — Qualité / tests *(moyenne)* ✅

### Livrables
- [x] Runner **Vitest** (`vitest.config.ts`)
- [x] Tests unitaires : moteur, IA, schémas Zod (`tests/unit/`)
- [x] Tests d’intégration API : register → login → create → input → finish
- [x] Scripts `npm test` / `npm run test:unit` / `npm run test:watch`
- [x] Checklist alignée (`spec-app/Checklist de Test.md`)

### Définition de terminé
- [x] CI locale : `lint` + `test` + `build` passent.
- [x] Régressions moteur / auth / zod couvertes.

---

## Phase 6 — Déploiement production *(haute)* ✅

### Livrables
- [x] Runbook : [`docs/runbook-production.md`](../docs/runbook-production.md) + templates `deploy/`
- [x] Variables prod documentées (`.env.example`, `deploy/env.production.example`)
- [x] Script smoke : `npm run smoke:prod` (`docs/smoke-prod.md`)
- [x] `README.md` : lien runbook + état déploiement
- [x] **Cutover VPS** : DNS `pong-ai.basillecorp.dev` → VPS (Nginx + TLS + PM2)
- [x] Smoke HTTPS vert (`SMOKE_PROD_OK`)
- [x] PvP join API validé en prod

### Définition de terminé
- [x] Domaine public stable ; smoke auth + matchs + scores OK.

---

## Phase 7 — Polish optionnel *(backlog)* ✅

- [x] Redis / store partagé : **documenté** (`docs/redis-store.md`) — mémoire + 1 process reste le défaut
- [x] Interpolation / prédiction client : `PongGame` / smoother
- [x] Matchmaking automatique : file `/api/matchmaking` + bouton lobby
- [x] Sons / particules rétro (toggle Sons ON/OFF)
- [x] Thèmes charte : Classic / Light (`ThemeToggle`, `data-theme`)
- [x] Pages légales : `/legal/cgu`, `/legal/confidentialite` + footer
- [x] Preview Vercel documentée : `docs/vercel-preview.md`
- [x] Optimisations chargement menu (`/play` code-split, modales ouvertes immédiatement, `loading.tsx`)

---

## Phase 8 — Évolutions post-MVP *(backlog)*

Idées produit au-delà du MVP. À prioriser au cas par cas (pas d’ordre figé).

### IA & contenu
- [ ] Brancher des IA externes (LLM / agents) : ChatGPT, Gemini, DeepSeek, etc. (API + personas / niveaux, quotas, coûts)
- [ ] Version anglaise de l’interface (i18n FR/EN, sélecteur de langue, pages légales traduites)

### Spectateurs & défis
- [ ] Regarder les parties des autres (mode spectateur live, liste des matchs en cours)
- [ ] Défier / prendre le vainqueur d’une partie (file « roi de la colline »)
- [ ] Demander la revanche à son adversaire (invite post-match acceptée / refusée)

### Formats de partie (options au menu / lobby)

Choix proposé avant de lancer ou rejoindre une partie (PvP, PvIA, IAvIA). Chaque format définit la durée et la structure de la session, pas seulement le mode joueurs/IA.

- [x] **Partie rapide** — une seule partie standard (format actuel : premier à 10 points, affichage CRT 00–09). Point de départ pour les autres formats.
- [ ] **Partie en 3 manches** — les mêmes adversaires enchaînent **trois parties** d’affilée ; celui qui en remporte le plus gagne la série (ex. 2–1). Entre les manches : écran intermédiaire (score de série, courte pause), persistance du vainqueur de série en base, CTA revanche / retour menu.
- [ ] **Tournoi** — le joueur rejoint un **tournoi multi-joueurs** : chaque vainqueur d’un match affronte le vainqueur d’un autre match, et ainsi de suite jusqu’à la **finale**. Livrables cibles : création / inscription tournoi, bracket (simple élimination), file d’attente des matchs, progression automatique des gagnants, podium et historique tournoi.

#### Détail technique (backlog)
- [ ] Modèle de données : `MatchSeries` (best-of-3), `Tournament`, `TournamentBracket`, lien `Game` ↔ parent série / tournoi
- [ ] API : créer / rejoindre avec `format: 'quick' | 'best-of-3' | 'tournament'`
- [ ] UI menu `/play` : sélecteur de format + règles affichées avant le coup d’envoi
- [ ] Règles serveur : enchaînement des manches sans changer d’adversaires ; clôture tournoi quand un seul vainqueur reste

### Formats compétitifs (extensions)
- [ ] Tournois avancés : double élimination, tailles variables (4 / 8 / 16 joueurs), inscriptions fermées à heure fixe
- [ ] Podium public et page récap d’un tournoi terminé

### Streaming
- [ ] Diffuser sur Twitch et d’autres plateformes (overlay / OBS, clés API, branding match)

### Personnalisation & gameplay
- [ ] Changer le thème et le style du jeu (skins terrain / raquettes / balle, palettes rétro)
- [ ] Bonus et effets spéciaux en partie (power-ups : accélération, taille raquette, multi-balles, etc.)
- [ ] **Difficulté progressive pendant l’échange** (autorité serveur) :
  - [ ] Après un délai configurable sans point, réduire la longueur des deux raquettes
  - [ ] En parallèle, accélérer la vitesse de la balle
  - [ ] Répéter le cycle (raquettes encore plus courtes + balle plus rapide) à intervalle régulier tant qu’aucun point n’est marqué
  - [ ] Au point marqué : reset longueur des raquettes + vitesse de balle aux valeurs normales pour l’échange suivant
  - [ ] Sync client (rendu + physique) cohérente PvP / PvIA / IAvIA / démo ; plafonds min/max pour rester jouable

### Conformité & consentement
- [ ] Modale cookies : consentement (accepter / refuser / personnaliser), mémoriser le choix, lien confidentialité

---

## Phase 9 — Mobile : mise en page et contrôles *(priorité haute)*

Rendre le jeu réellement jouable sur smartphone.

### Mise en page mobile
- [ ] Layout dédié mobile (menu, lobby, partie, résultat, auth)
- [ ] CRT / canvas adaptés aux petits viewports (safe area, portrait / paysage)
- [ ] Boutons et zones tactiles ≥ 44px, sans chevauchement
- [ ] Validation iOS Safari + Android Chrome
- [x] Page d’accueil centrée sur mobile (hero CRT + bloc CTA)

### Contrôles mobile (spécifiques tactile)
- [x] Boutons on-screen haut / bas pour la raquette (sous le CRT, style phosphore)
- [ ] Contrôle tactile direct : glisser / suivre le doigt pour déplacer la raquette
- [ ] 1 doigt = joueur local ; bloquer le scroll pendant le match
- [x] Feedback pressed/active des touches, cohérent avec le look CRT
- [x] Pas de conflit avec le clavier desktop (W/S, flèches, espace inchangés)

### Critère de terminé
- [ ] Une partie PvIA / démo jouable entièrement au doigt
- [ ] Layout stable pendant le match (pas de zoom / jitter)
- [ ] Aucune régression des contrôles clavier desktop

---

## Ordre d’exécution recommandé

```text
0 Sync → 1 PvP → 2 UX → 3 Sécu → 4 Persist → 5 Tests → 6 Prod → 7 Polish  ✅
                                                                              ↓
                                                         9 Mobile (priorité) + 8 Évolutions (backlog)
```

---

## Fondations livrées (ex-milestones 1–7)

Synthèse de l’ancienne roadmap « milestones » — tout ce qui suit est **déjà en place** (détail dans les phases 0–7 ci-dessus) :

| Ancien jalon | Contenu | Statut |
|--------------|---------|--------|
| M1 Fondations data + auth | Prisma, register, NextAuth, bcrypt, zod | ✅ |
| M2 Moteur serveur | Tick, collisions, IA, store match, API games | ✅ |
| M3 Temps réel | Pusher + polling, inputs serveur, rendu sync | ✅ (phase 0–1) |
| M4 Frontend rétro | Menu, canvas CRT, BEM | ✅ (+ résultat phase 2) |
| M5 Modes de jeu | PvP, PvIA, IAvIA, démo | ✅ |
| M6 Scores / leaderboard | finish, results, leaderboard, stats IA | ✅ (phase 4) |
| M7 Qualité & déploiement | Vitest, runbook, smoke prod | ✅ (phases 5–6) |

---

## Risques & décisions

| Risque | Impact | Mitigation |
|--------|--------|------------|
| Pusher mal configuré en prod | PvP dégradé | Polling fallback toujours actif |
| Store match en mémoire + multi-instances | États divergents | 1 process Node en MVP, ou Redis (`docs/redis-store.md`) |
| Doc hors sujet / doublons roadmap | Confusion priorités | **Ce fichier seul** |

**Décision MVP** : Pusher + polling, un seul process Node, Postgres. Pas de Socket.io.

---

## Suivi

Cocher les cases au fur et à mesure. Après chaque avancée significative, mettre à jour :

1. **Ce fichier** (`spec-app/roadmap.md`)
2. `spec-app/Checklist de Test.md`
3. `README.md` si le parcours utilisateur change

> Note : `spec-app/cahier des charges/roadmap-v2.md` appartient à un autre produit (Easy-Novels) — **hors scope** Pong AI.
