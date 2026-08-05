# Checklist de Test - Pong AI (Execution QA)

Objectif: verifier le projet de bout en bout avant validation finale.

**Automatisation (phase 5–6)** :
- Unitaires + integration : `npm test` (Vitest) — moteur, IA, schemas Zod, flux API
- Persistance : `npm run smoke:persistence`
- Production : `npm run smoke:prod` (voir `docs/smoke-prod.md` + `docs/runbook-production.md`)
- Qualite CI locale : `npm run lint && npm test && npm run build`

## Legende statut
- `TODO`: non teste
- `OK`: valide
- `KO`: echec
- `BLOQUE`: non testable (dependance manquante)
- `AUTO`: couvert par tests automatises (voir preuve)

## Format de suivi

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-00 | Exemple | QA1 | TODO | AAAA-MM-JJ | lien capture / log |

---

## 1) Installation, environnement et lancement

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-001 | `npm install` termine sans erreur bloquante | Auto | OK | 2026-08-05 | deps + vitest |
| T-002 | `npm run dev` demarre correctement | Auto | OK | 2026-08-05 | :3001 |
| T-003 | `npm run build` passe sans erreur | Auto | OK | 2026-08-05 | next build |
| T-004 | `npm run start` fonctionne en mode production local |  | TODO |  |  |
| T-005 | Variables d'environnement obligatoires renseignees | Auto | OK | 2026-08-05 | .env |
| T-006 | App accessible en local (`http://localhost:3001`) | Auto | OK | 2026-08-05 | HTTP 200 |

---

## 2) Authentification et comptes utilisateur

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-010 | Creation de compte valide | Auto | OK | 2026-08-05 | tests/integration/api-flow |
| T-011 | Refus donnees invalides (email/password) |  | TODO |  |  |
| T-012 | Refus des doublons (email/username) |  | TODO |  |  |
| T-013 | Connexion utilisateur valide | Auto | OK | 2026-08-05 | api-flow |
| T-014 | Deconnexion utilisateur valide |  | TODO |  |  |
| T-015 | Session persistante apres refresh |  | TODO |  |  |
| T-016 | Routes protegees inaccessibles sans session | Auto | OK | 2026-08-05 | lobbies 401 |
| T-017 | Mot de passe jamais renvoye en clair | Auto | OK | 2026-08-05 | select user sans hash |
| T-018 | Messages d'erreur auth non sensibles |  | TODO |  |  |

---

## 3) API backend (sanity checks)

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-020 | Endpoint register retourne `201/400/409` correctement | Auto | OK | 2026-08-05 | api-flow 201/409 |
| T-021 | Endpoint login/session retourne `200/401` correctement | Auto | OK | 2026-08-05 | api-flow session |
| T-022 | Validation `zod` active sur payloads games | Auto | OK | 2026-08-05 | tests/unit/schemas |
| T-023 | Messages d'erreur API comprehensibles frontend |  | TODO |  |  |
| T-024 | Routes critiques exigent session valide | Auto | OK | 2026-08-05 | openLobbies 401 |

---

## 4) Moteur de jeu serveur autoritaire

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-030 | Initialisation match correcte (balle/raquettes/score/statut) | Auto | OK | 2026-08-05 | tests/unit/engine |
| T-031 | Tick serveur met a jour correctement l'etat | Auto | OK | 2026-08-05 | engine.test |
| T-032 | Collisions murs/raquettes valides |  | TODO |  |  |
| T-033 | Incrementation score correcte | Auto | OK | 2026-08-05 | engine.test point |
| T-034 | Fin de match au score max | Auto | OK | 2026-08-05 | engine.test |
| T-035 | Gagnant correctement determine | Auto | OK | 2026-08-05 | engine.test |
| T-036 | Le client envoie uniquement des inputs |  | TODO |  | manuel |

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

Script automatise : `npm run smoke:persistence` (voir `docs/smoke-persistence.md`).  
Validation redemarrage Node : 2026-08-05 — leaderboard + ai/stats + Game FINISHED inchanges apres kill/restart `next` :3001.

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-070 | Fin de match persistee (mode/score/duree/gagnant) | Auto | OK | 2026-08-05 | smoke: demo 0-7 FINISHED en Prisma |
| T-071 | Historique utilisateur affiche les matchs reels | Auto | OK | 2026-08-05 | smoke: GET /api/results ≥ 1 |
| T-072 | Leaderboard mis a jour apres matchs | Auto | OK | 2026-08-05 | smoke: GET /api/leaderboard |
| T-073 | Highscores coherents avec la base | Auto | OK | 2026-08-05 | restart Next: lb=5 inchange |
| T-074 | Stats IA vs IA correctement incrementees | Auto | OK | 2026-08-05 | smoke: predictive.wins ≥ 1 |

---

## 9) Interface et charte graphique

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-080 | UI conforme a la charte Pong retro | Auto | OK | 2026-08-05 | tokens + ThemeToggle Classic/Light |
| T-081 | Convention BEM respectee sur echantillon composants | Auto | OK | 2026-08-05 | ThemeToggle/SiteFooter/LegalDoc |
| T-082 | CSS local present dans chaque dossier composant | Auto | OK | 2026-08-05 | phase 7 composants |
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
| T-110 | Pages legales accessibles | Auto | OK | 2026-08-05 | /legal/cgu + /legal/confidentialite |
| T-111 | Domaine prod mentionne: `https://pong-ai.basillecorp.dev` | Auto | OK | 2026-08-05 | README + runbook |
| T-112 | Contact legal coherent dans les docs |  | TODO |  |  |
| T-113 | README / roadmap / CDC / techno aligns | Auto | OK | 2026-08-05 | README déploiement |

---

## 13) Deploiement (test puis prod)

| ID | Test | Responsable | Statut | Date | Preuve |
|----|------|-------------|--------|------|--------|
| T-120 | Vercel preview deploy OK |  | BLOQUE | 2026-08-05 | Domaine sur Vercel mais API 500 (pas de DB) |
| T-121 | Vercel build OK |  | BLOQUE | 2026-08-05 | Front 200, APIs 500 |
| T-122 | Variables env Vercel configurees |  | KO | 2026-08-05 | register/leaderboard 500 |
| T-123 | Parcours critique online valide (auth + 4 modes + scores) |  | BLOQUE | 2026-08-05 | Attente cutover VPS |
| T-124 | Build/start Node local prod OK (`npm run build && npm run start`) | Auto | OK | 2026-08-05 | smoke:prod local :3010 |
| T-125 | PostgreSQL externe validee | Auto | OK | 2026-08-05 | Docker local + runbook PG |
| T-126 | HTTPS + domaine `pong-ai.basillecorp.dev` prets | Auto | BLOQUE | 2026-08-05 | HTTPS Vercel OK ; DB KO — cutover VPS |
| T-127 | Pas de dependance bloquante specifique Vercel | Auto | OK | 2026-08-05 | runbook VPS Node |

---

## 14) Go / No-Go final

| ID | Critere | Responsable | Statut | Date | Preuve |
|----|---------|-------------|--------|------|--------|
| G-001 | Auth fonctionnelle complete |  | TODO |  |  |
| G-002 | 4 modes de jeu fonctionnels bout en bout |  | TODO |  |  |
| G-003 | Temps reel stable sur match a 2 clients |  | TODO |  |  |
| G-004 | Resultats + historique + leaderboard fiables |  | TODO |  |  |
| G-005 | UI conforme a la charte Pong AI |  | TODO |  |  |
| G-006 | Deploiement Vercel valide pour test |  | KO | 2026-08-05 | DB absente sur Vercel |
| G-007 | Projet pret pour bascule vers `pong-ai.basillecorp.dev` | Auto | OK | 2026-08-05 | runbook + deploy/ + smoke:prod |
