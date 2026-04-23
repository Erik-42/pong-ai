# Cahier des Charges - Projet "Pong AI"

## 1. Presentation du projet

`Pong AI` est un jeu de Pong jouable dans le navigateur avec plusieurs modes:
- joueur contre joueur (humain vs humain),
- joueur contre IA,
- IA contre IA (choix des deux IA),
- mode auto (application contre elle-meme).

Le projet inclut:
- un frontend (menu, jeu, auth, historique, highscores),
- un backend (utilisateurs, sessions, logique de match, resultats),
- un systeme temps reel,
- une persistance des donnees.

La **reference de deploiement** est la **production** sur serveur dedie (`https://pong-ai.basillecorp.dev`). Un hebergement type Vercel peut servir de **test ou preview optionnel**, sans piloter les choix d'architecture.

## 2. Objectifs fonctionnels

### A. Gestion des utilisateurs
- Creation de compte (username, email, mot de passe).
- Connexion/deconnexion.
- Session utilisateur securisee.
- Acces protege aux fonctionnalites liees au profil.

### B. Gestion des parties
- Creer une partie avec selection du mode.
- Rejoindre une partie en attente (mode PvP).
- Lancer, suivre et terminer une partie.
- Sauvegarder resultat, score, duree, vainqueur.

### C. Modes de jeu obligatoires
- **player-vs-player**: deux humains connectes.
- **player-vs-ai**: un humain contre une IA choisie.
- **ai-vs-ai**: IA1 contre IA2 (choix explicite des deux IA).
- **ai-auto**: demonstration automatique.

### D. IA disponibles
- IA random (facile),
- IA chaser (moyen),
- IA predictive (difficile),
- IA perfect (extreme).

### E. Statistiques et classement
- Historique des matchs utilisateur.
- Leaderboard global.
- High score global.
- Statistiques IA vs IA (victoires/defaites).

### F. Interface utilisateur
- Menu principal clair.
- Ecran de jeu retro (style Pong original).
- Ecrans auth (inscription, connexion).
- Ecran resultats + ecran highscores/historique.
- Responsive minimal desktop/tablette.

## 3. Exigences techniques

### A. Stack principale
- `Next.js + TypeScript` (frontend + backend API).
- `Prisma + PostgreSQL` pour les donnees persistantes.
- `Auth.js / NextAuth` pour la gestion de session.
- Provider temps reel gere (Pusher).

### B. Architecture de code
- Composants independants et reutilisables.
- Convention CSS **BEM** obligatoire.
- Fichier CSS dans le dossier du composant concerne.
- Nom des fichiers coherent avec le dossier.
- Separation claire `UI` / `logique metier` / `services serveur`.

### C. Etat autoritaire serveur
- Le serveur calcule la physique du match.
- Le client envoie seulement les inputs (up/down/pause).
- Le serveur publie l'etat courant via temps reel.

### D. Securite
- Hash des mots de passe.
- Validation des payloads API.
- Protection des routes sensibles.
- Journalisation minimale des erreurs serveur.

## 4. Strategie de deploiement

### A. Environnement de production (objectif)
- Deploiement sur serveur dedie (Node en execution continue).
- Domaine cible: `https://pong-ai.basillecorp.dev`.
- HTTPS, PostgreSQL externe persistante, variables d'environnement centralisees.
- Validation du parcours complet: auth, matchs (dont multijoueur), scores, historique.

### B. Environnement de test (optionnel)
- Preview ou hebergement ephemere (ex. Vercel) **uniquement** pour demonstration, sans contraindre la conception du temps reel ni du stockage des matchs en cours.

## 5. Modele de donnees minimum

Tables/entites minimales:
- `User`
- `Game`
- `GameParticipant`
- `LeaderboardEntry`

Champs importants:
- mode de jeu, statut du match, score gauche/droite,
- type de joueur (humain/IA), type IA,
- date de creation/fin, gagnant.

## 6. Livrables attendus

1. Backend auth + base de donnees operationnels.
2. Moteur de jeu serveur + API de controle des matchs.
3. Integration temps reel fonctionnelle.
4. Frontend complet (menu, jeu, auth, resultats, highscores).
5. Sauvegarde des matchs + leaderboard + statistiques IA.
6. Documentation de deploiement **production** (serveur dedie) ; note optionnelle pour preview / test si besoin.

## 7. Criteres d'acceptation

- Un utilisateur peut creer un compte et se connecter.
- Deux utilisateurs connectes peuvent jouer en temps reel.
- Un utilisateur peut jouer contre une IA choisie.
- Une IA peut jouer contre une autre IA (selection IA1/IA2).
- Le mode auto fonctionne sans intervention humaine.
- Les resultats sont persistants et visibles en historique.
- Le leaderboard est alimente par les matchs termines.
- L'application est deployable en **production** sur serveur dedie (`https://pong-ai.basillecorp.dev`).
- L'application reste portable (pas de dependance obligatoire a un hebergeur precis).

## 8. Contraintes et risques

- En **production** sur un seul Node (ou avec plusieurs workers), prevoir ou un **store partage** (ex. Redis) pour l'etat des matchs, ou un **seul worker** pour la boucle de jeu — sinon risque d'incoherence multijoueur.
- Eviter les dependances proprietaires non essentielles a un hebergeur.
- Garantir des performances stables sur navigateur standard.
