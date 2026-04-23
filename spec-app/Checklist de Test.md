# Checklist de Test - Pong AI (Execution QA)

Objectif: verifier le projet de bout en bout avant validation finale.

## Legende statut
- `TODO`: non teste
- `OK`: valide
- `KO`: echec
- `BLOQUE`: non testable (dependance manquante)

## Format de suivi

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-00 | Exemple | QA1 | TODO | AAAA-MM-JJ | lien capture / log |

---

## 1) Installation, environnement et lancement

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-001 | `npm install` termine sans erreur bloquante |  | TODO |  |  |
| T-002 | `npm run dev` demarre correctement |  | TODO |  |  |
| T-003 | `npm run build` passe sans erreur |  | TODO |  |  |
| T-004 | `npm run start` fonctionne en mode production local |  | TODO |  |  |
| T-005 | Variables d'environnement obligatoires renseignees |  | TODO |  |  |
| T-006 | App accessible en local (`http://localhost:3000`) |  | TODO |  |  |

---

## 2) Authentification et comptes utilisateur

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-010 | Creation de compte valide |  | TODO |  |  |
| T-011 | Refus donnees invalides (email/password) |  | TODO |  |  |
| T-012 | Refus des doublons (email/username) |  | TODO |  |  |
| T-013 | Connexion utilisateur valide |  | TODO |  |  |
| T-014 | Deconnexion utilisateur valide |  | TODO |  |  |
| T-015 | Session persistante apres refresh |  | TODO |  |  |
| T-016 | Routes protegees inaccessibles sans session |  | TODO |  |  |
| T-017 | Mot de passe jamais renvoye en clair |  | TODO |  |  |
| T-018 | Messages d'erreur auth non sensibles |  | TODO |  |  |

---

## 3) API backend (sanity checks)

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-020 | Endpoint register retourne `201/400/409` correctement |  | TODO |  |  |
| T-021 | Endpoint login/session retourne `200/401` correctement |  | TODO |  |  |
| T-022 | Validation `zod` active sur payloads games |  | TODO |  |  |
| T-023 | Messages d'erreur API comprehensibles frontend |  | TODO |  |  |
| T-024 | Routes critiques exigent session valide |  | TODO |  |  |

---

## 4) Moteur de jeu serveur autoritaire

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-030 | Initialisation match correcte (balle/raquettes/score/statut) |  | TODO |  |  |
| T-031 | Tick serveur met a jour correctement l'etat |  | TODO |  |  |
| T-032 | Collisions murs/raquettes valides |  | TODO |  |  |
| T-033 | Incrementation score correcte |  | TODO |  |  |
| T-034 | Fin de match au score max |  | TODO |  |  |
| T-035 | Gagnant correctement determine |  | TODO |  |  |
| T-036 | Le client envoie uniquement des inputs |  | TODO |  |  |

---

## 5) Modes de jeu obligatoires

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-040 | `player-vs-player`: creation partie OK |  | TODO |  |  |
| T-041 | `player-vs-player`: rejoindre partie en attente OK |  | TODO |  |  |
| T-042 | `player-vs-player`: synchro score/etat identique sur 2 clients |  | TODO |  |  |
| T-043 | `player-vs-ai`: selection IA avant lancement |  | TODO |  |  |
| T-044 | `player-vs-ai`: partie complete jouable |  | TODO |  |  |
| T-045 | `ai-vs-ai`: IA gauche/droite selectionnables |  | TODO |  |  |
| T-046 | `ai-vs-ai`: match sans input humain |  | TODO |  |  |
| T-047 | `ai-auto`: demarrage sans interaction |  | TODO |  |  |
| T-048 | `ai-auto`: boucle/fin conforme a la logique definie |  | TODO |  |  |

---

## 6) IA (comportements)

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-050 | IA `random` non deterministe |  | TODO |  |  |
| T-051 | IA `chaser` suit la balle |  | TODO |  |  |
| T-052 | IA `predictive` anticipe la trajectoire |  | TODO |  |  |
| T-053 | IA `perfect` plus performante que les autres |  | TODO |  |  |
| T-054 | Aucune IA ne casse la boucle de jeu |  | TODO |  |  |

---

## 7) Temps reel (Pusher)

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-060 | Publication updates sur le bon channel |  | TODO |  |  |
| T-061 | Reception updates en temps reel cote clients |  | TODO |  |  |
| T-062 | Join en cours de partie recupere un etat coherent |  | TODO |  |  |
| T-063 | Gestion deconnexion/reconnexion propre |  | TODO |  |  |
| T-064 | Fallback clair si clefs realtime absentes |  | TODO |  |  |

---

## 8) Persistance, resultats et leaderboard

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-070 | Fin de match persistee (mode/score/duree/gagnant) |  | TODO |  |  |
| T-071 | Historique utilisateur affiche les matchs reels |  | TODO |  |  |
| T-072 | Leaderboard mis a jour apres matchs |  | TODO |  |  |
| T-073 | Highscores coherents avec la base |  | TODO |  |  |
| T-074 | Stats IA vs IA correctement incrementees |  | TODO |  |  |

---

## 9) Interface et charte graphique

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-080 | UI conforme a la charte Pong retro |  | TODO |  |  |
| T-081 | Convention BEM respectee sur echantillon composants |  | TODO |  |  |
| T-082 | CSS local present dans chaque dossier composant |  | TODO |  |  |
| T-083 | Navigation menu -> lobby -> match -> resultats fluide |  | TODO |  |  |
| T-084 | Responsive desktop/tablette acceptable |  | TODO |  |  |
| T-085 | Focus clavier visible sur actions principales |  | TODO |  |  |

---

## 10) Performance et robustesse

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-090 | Pas de freeze UI en match standard |  | TODO |  |  |
| T-091 | CPU/memoire acceptables sur 10+ min |  | TODO |  |  |
| T-092 | Pas de fuite evidente apres navigation repetee |  | TODO |  |  |
| T-093 | Temps de chargement initial acceptable |  | TODO |  |  |
| T-094 | 20 matchs consecutifs sans degradation majeure |  | TODO |  |  |

---

## 11) Cas d'erreur et cas limites

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-100 | Join match inexistant -> message propre |  | TODO |  |  |
| T-101 | Action sans session sur route protegee -> refus propre |  | TODO |  |  |
| T-102 | Double soumission formulaires geree |  | TODO |  |  |
| T-103 | Perte reseau en partie -> comportement explicite |  | TODO |  |  |
| T-104 | Refresh en partie -> reprise coherente ou message clair |  | TODO |  |  |

---

## 12) Legal et conformite documentaire

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-110 | Pages legales accessibles |  | TODO |  |  |
| T-111 | Domaine prod mentionne: `https://pong-ai.basillecorp.dev` |  | TODO |  |  |
| T-112 | Contact legal coherent dans les docs |  | TODO |  |  |
| T-113 | README / roadmap / CDC / techno aligns |  | TODO |  |  |

---

## 13) Deploiement (test puis prod)

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-120 | Vercel preview deploy OK |  | TODO |  |  |
| T-121 | Vercel build OK |  | TODO |  |  |
| T-122 | Variables env Vercel configurees |  | TODO |  |  |
| T-123 | Parcours critique online valide (auth + 4 modes + scores) |  | TODO |  |  |
| T-124 | Build/start Node local prod OK (`npm run build && npm run start`) |  | TODO |  |  |
| T-125 | PostgreSQL externe validee |  | TODO |  |  |
| T-126 | HTTPS + domaine `pong-ai.basillecorp.dev` prets |  | TODO |  |  |
| T-127 | Pas de dependance bloquante specifique Vercel |  | TODO |  |  |

---

## 14) Go / No-Go final

| ID | Critere | Responsable | Statut | Date | Preuve |
|----|---------|-------------|--------|------|--------|
| G-001 | Auth fonctionnelle complete |  | TODO |  |  |
| G-002 | 4 modes de jeu fonctionnels bout en bout |  | TODO |  |  |
| G-003 | Temps reel stable sur match a 2 clients |  | TODO |  |  |
| G-004 | Resultats + historique + leaderboard fiables |  | TODO |  |  |
| G-005 | UI conforme a la charte Pong AI |  | TODO |  |  |
| G-006 | Deploiement Vercel valide pour test |  | TODO |  |  |
| G-007 | Projet pret pour bascule vers `pong-ai.basillecorp.dev` |  | TODO |  |  |
