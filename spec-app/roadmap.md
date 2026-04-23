# Roadmap - Pong AI (Next.js + Vercel)

## Objectif produit
Livrer un Pong web multijoueur temps réel, avec comptes utilisateurs, classement, historique des matchs, modes IA complets, et rendu visuel fidèle au Pong original.

## Contraintes techniques
- Frontend + backend: `Next.js` + `TypeScript`
- Temps réel managé: `Pusher`
- Base de données: PostgreSQL managé + `Prisma`
- Authentification: `Auth.js/NextAuth` (credentials)
- Déploiement: Vercel gratuit pour validation + cible serveur dédié pour production
- Convention UI: BEM + composants réutilisables + CSS local au composant

## Stratégie d'environnement
- `Environnement test`: Vercel pour valider rapidement l'idée et les flux.
- `Environnement production`: serveur dédié (Node) avec la même base applicative.
- `Domaine production cible`: `https://pong-ai.basillecorp.dev`
- Le développement doit rester **platform-agnostic** pour limiter les migrations.

## Milestone 1 - Fondations data + auth (priorité haute)
### Livrables
- Schéma Prisma stable (`User`, `Game`, `GameParticipant`, `LeaderboardEntry`, enums).
- Endpoints d'auth: inscription, connexion, session.
- Hash mot de passe (`bcrypt`) + validation payloads (`zod`).
- Protection des routes API nécessitant un utilisateur connecté.

### Définition de terminé
- Un utilisateur peut créer un compte et se connecter.
- Les sessions sont valides et persistées.
- Les routes privées refusent les accès non authentifiés.

## Milestone 2 - Moteur de jeu serveur autoritaire (priorité haute)
### Livrables
- Moteur backend: boucle de tick, collisions, score, fin de partie.
- Registre IA modulaires: `random`, `chaser`, `predictive`, `perfect`.
- Gestion des états de match: `waiting`, `playing`, `finished`.
- API de contrôle: créer partie, rejoindre, envoyer input, récupérer état.

### Définition de terminé
- Le serveur décide de l'état du jeu (anti-triche).
- Les modes IA produisent des comportements distincts.

## Milestone 3 - Temps réel et synchronisation (priorité haute)
### Livrables
- Intégration Pusher (channels par partie).
- Broadcast d'état et d'événements match.
- Gestion client des inputs clavier et des updates réseau.
- Fallback lisible si les variables d'environnement temps réel manquent.

### Définition de terminé
- Deux clients voient le même match en quasi temps réel.
- Les actions joueur sont visibles côté adversaire.

## Milestone 4 - Frontend jeu et UX rétro (priorité haute)
### Livrables
- Refonte en composants indépendants et réutilisables.
- Respect strict BEM et CSS local par dossier de composant.
- Menu principal, lobby, écran de match, écran résultat.
- Rendu canvas rétro: fond noir, éléments blancs, style Pong classique.

### Définition de terminé
- L'expérience visuelle est cohérente avec Pong original.
- Navigation complète sans rupture UX.

## Milestone 5 - Modes de jeu complets (priorité haute)
### Livrables
- `player-vs-player` (2 humains)
- `player-vs-ai` (humain contre IA sélectionnée)
- `ai-vs-ai` (choix IA gauche et IA droite)
- `ai-auto` (application contre elle-même, mode démo)

### Définition de terminé
- Les 4 modes sont accessibles depuis le menu.
- Chaque mode aboutit à une partie jouable de bout en bout.

## Milestone 6 - Scores, historique, leaderboard (priorité moyenne)
### Livrables
- Persistance de fin de match (mode, score, durée, gagnant).
- Historique utilisateur.
- Leaderboard global utilisateurs.
- Statistiques IA vs IA.

### Définition de terminé
- Les résultats sont visibles après redémarrage.
- Le classement reflète correctement les résultats.

## Milestone 7 - Qualité, tests, déploiement (priorité haute)
### Livrables
- Tests unitaires (moteur + IA).
- Tests d'intégration API (auth + games).
- Documentation `.env` (`DATABASE_URL`, `NEXTAUTH_SECRET`, clés Pusher).
- Vérification `npm run lint` + `npm run build`.
- Guide de déploiement Vercel.
- Guide de bascule vers serveur dédié (variables, build/start, persistance, réseau).

### Définition de terminé
- Build et lint passent en local.
- Déploiement Vercel opérationnel.

## Dépendances critiques
1. Auth et base de données avant les routes de scores et historique.
2. Moteur serveur avant la synchronisation temps réel complète.
3. Temps réel avant validation définitive du mode PvP.
4. Données persistées avant leaderboard final.

## Critères de validation finaux
- Création de compte et connexion fonctionnelles.
- PvP temps réel entre deux utilisateurs connectés.
- PvIA fonctionnel avec IA sélectionnable.
- IAvsIA fonctionnel avec sélection IA1/IA2.
- Mode auto fonctionnel.
- Historique + highscores alimentés par les résultats.
- Application déployable et fonctionnelle sur Vercel gratuit.
