# Roadmap - Pong AI (Next.js + TypeScript)

## Objectif produit
Livrer un Pong web multijoueur temps réel, avec comptes utilisateurs, classement, historique des matchs, modes IA complets, et rendu visuel fidèle au Pong original.

**Référence d’architecture** : déploiement **production** sur serveur dédié (Node long-running, même processus ou services co-localisés), domaine cible `https://pong-ai.basillecorp.dev`.  
**Vercel** : uniquement **environnement de test / démo optionnel**, sans piloter les choix techniques.

## Contraintes techniques
- [x] Frontend + backend: `Next.js` + `TypeScript`
- [x] Temps réel: `Pusher` (bibliothèques + helpers présents ; **pas encore câblé au gameplay**) — en prod, **WebSocket maison** ou Pusher restent possibles selon l’implémentation finale
- [x] Base de données: PostgreSQL + `Prisma` (schéma + client ; **migrations / instance à fournir**)
- [x] Authentification: `Auth.js/NextAuth` (credentials)
- [x] Cible production: serveur dédié (Node), `npm run build && npm run start` (ou équivalent PM2/Docker)
- [x] Convention UI: BEM + composants réutilisables + CSS local au composant (sur les écrans / composants actuels)

## Stratégie d'environnement
- [x] `Production` (objectif): serveur dédié, processus stable, état de match **cohérent** (mémoire partagée ou Redis si plusieurs workers).
- [ ] `Production`: runbook détaillé (build, variables, HTTPS, PostgreSQL, sauvegardes, `pong-ai.basillecorp.dev`).
- [x] `Domaine production cible`: `https://pong-ai.basillecorp.dev`
- [ ] `Test optionnel`: Vercel ou preview — **hors périmètre de conception** ; sert seulement à une démo rapide si besoin.
- [x] Code et config restent **portables** (pas de dépendance obligatoire à un hébergeur précis).

## Milestone 1 - Fondations data + auth (priorité haute)
### Livrables
- [x] Schéma Prisma stable (`User`, `Game`, `GameParticipant`, `LeaderboardEntry`, enums).
- [x] Endpoints d'auth: inscription (`/api/auth/register`), connexion / session (`NextAuth`).
- [x] Hash mot de passe (`bcrypt`) + validation payloads (`zod`).
- [ ] Protection **exhaustive** des routes API sensibles (inventaire + règles métier pour `games`, etc.).

### Définition de terminé
- [x] Un utilisateur peut créer un compte et se connecter (UI + API).
- [x] Les sessions sont valides et persistées (JWT + `SessionProvider`).
- [x] Les routes privées refusent les accès non authentifiés (ex. `/api/results`).

## Milestone 2 - Moteur de jeu serveur autoritaire (priorité haute)
### Livrables
- [x] Moteur backend: boucle de tick, collisions, score, fin de partie (`lib/server/game-engine`).
- [x] Registre IA modulaires: `random`, `chaser`, `predictive`, `perfect` (côté serveur).
- [x] Gestion des états de match: `waiting`, `playing`, `finished` (store + types).
- [x] API de contrôle: créer partie, rejoindre, envoyer input, tick, fin (`PUT /api/games/[id]`).

### Définition de terminé
- [ ] Le serveur est la **seule** source de vérité pendant une partie en ligne (aujourd’hui le canvas joue encore en local).
- [x] Les modes IA côté **client** (`AIController`) produisent des comportements distincts.

## Milestone 3 - Temps réel et synchronisation (priorité haute)
### Livrables
- [x] Intégration Pusher (serveur + client) — **code présent**.
- [ ] Abonnement client aux channels par partie + **rendu du jeu** à partir des mises à jour réseau.
- [ ] Gestion client des inputs clavier **envoyés au serveur** + application des états reçus.
- [ ] Fallback lisible et testé si les variables d'environnement temps réel manquent.

### Définition de terminé
- [ ] Deux clients voient le même match en quasi temps réel.
- [ ] Les actions joueur sont visibles côté adversaire.

## Milestone 4 - Frontend jeu et UX rétro (priorité haute)
### Livrables
- [x] Composants principaux: menu (`GameSelector`), jeu (`PongGame`), stats (`Stats`).
- [x] BEM + CSS local sur ces composants (+ pages auth dans `globals.css`).
- [ ] Refonte complète: lobby dédié, écran match, **écran résultat** (au-delà de panneaux dans le menu).
- [x] Rendu canvas rétro: fond noir, éléments blancs, style Pong classique.

### Définition de terminé
- [x] L'expérience visuelle du canvas est cohérente avec Pong original.
- [ ] Navigation complète sans rupture UX (flux post-match, retours, états chargement/erreur partout).

## Milestone 5 - Modes de jeu complets (priorité haute)
### Livrables
- [ ] `player-vs-player` (**2 humains en ligne**, 2 navigateurs synchronisés).
- [x] `player-vs-ai` (humain contre IA sélectionnée) — **local canvas**.
- [x] `ai-vs-ai` (choix IA gauche et IA droite) — **local canvas**.
- [x] `ai-auto` (application contre elle-même, mode démo) — **local canvas**.

### Définition de terminé
- [x] Les 4 modes sont accessibles depuis le menu.
- [x] Chaque mode aboutit à une partie jouable **en local**.
- [ ] PvP humain vs humain **validé en ligne** (même état serveur pour les deux).

## Milestone 6 - Scores, historique, leaderboard (priorité moyenne)
### Livrables
- [x] Persistance de fin de match (statut, scores, gagnant, durée — via API `finish`).
- [x] Historique utilisateur (`GET /api/results` + bouton menu).
- [x] Leaderboard global utilisateurs (`GET /api/leaderboard` + bouton menu).
- [x] Statistiques IA vs IA (`GET /api/ai/stats` agrégé depuis la base).

### Définition de terminé
- [ ] Les résultats sont visibles après redémarrage **avec base PostgreSQL migrée et alimentée** (à valider sur environnement réel).
- [ ] Le classement reflète correctement les résultats **sur données réelles** (jeux de test + vérif manuelle).

## Milestone 7 - Qualité, tests, déploiement (priorité haute)
### Livrables
- [ ] Tests unitaires (moteur + IA).
- [ ] Tests d'intégration API (auth + games).
- [x] Documentation `.env` partielle (`README`: `DATABASE_URL`, `NEXTAUTH_SECRET`, clés Pusher).
- [x] Vérification `npm run lint` + `npm run build` (build OK ; Prisma 5 + `dynamic = force-dynamic` sur les routes concernées).
- [ ] Guide de déploiement **production** (serveur dédié : Node, HTTPS, PostgreSQL, variables, smoke tests, `pong-ai.basillecorp.dev`).
- [ ] (Optionnel) Note courte « preview Vercel » sans en faire un prérequis produit.

### Définition de terminé
- [x] Build et lint passent en local.
- [ ] Déploiement **production** opérationnel et **smoké** de bout en bout.

## Milestone 8 - Mobile : mise en page et contrôles (priorité haute)
### Livrables — mise en page
- [ ] Mise en page responsive dédiée mobile (menu, lobby, partie, résultat, auth).
- [ ] Cadre CRT et canvas adaptés aux petits viewports (safe area, orientation portrait / paysage).
- [ ] Typo, boutons et espacements touch-friendly (cibles ≥ 44px, pas de chevauchement).
- [ ] Tests manuels iOS Safari + Android Chrome (viewport, encoches, clavier virtuel).

### Livrables — contrôles mobile uniquement
- [ ] Boutons on-screen pour contrôler la raquette (haut / bas, éventuellement pause).
- [ ] Contrôle tactile direct de la raquette (glisser / suivre le doigt sur l’écran).
- [ ] Mapping clair : 1 doigt = raquette du joueur local ; pas de conflit avec le scroll de page.
- [ ] Feedback visuel des touches tactiles (pressed / active) sans casser le look CRT.
- [ ] Désactivation ou adaptation du clavier quand l’UI tactile est active (éviter double input).

### Définition de terminé
- [ ] Une partie PvIA / démo est jouable entièrement au doigt sur smartphone.
- [ ] La mise en page mobile reste lisible et stable pendant le match (pas de zoom / jitter layout).
- [ ] Aucune régression desktop clavier (W/S, flèches, espace).

## Dépendances critiques
1. [x] Auth et schéma base avant les routes de scores et historique (structure prête).
2. [x] Moteur serveur avant la synchronisation temps réel complète (code présent).
3. [ ] Temps réel + client synchronisé avant validation définitive du mode PvP.
4. [ ] Données persistées en environnement réel avant leaderboard « prod ».
5. [ ] Milestone 4 / UX jeu stable avant peaufinage mobile (layout + contrôles tactiles).

## Critères de validation finaux
- [x] Création de compte et connexion fonctionnelles (en local / avec DB configurée).
- [ ] PvP temps réel entre deux utilisateurs connectés.
- [x] PvIA fonctionnel avec IA sélectionnable (canvas local).
- [x] IAvsIA fonctionnel avec sélection IA1/IA2 (canvas local).
- [x] Mode auto fonctionnel.
- [x] Historique + highscores: **API + déclenchement fin de partie côté client** (à valider avec DB réelle).
- [x] Application **buildable** (`next build` OK).
- [ ] Application déployée et **smokée** en **production** sur `https://pong-ai.basillecorp.dev` (parcours auth + matchs + scores).
- [ ] Expérience **mobile** : layout dédié + contrôles tactiles (boutons + glisser) validés.