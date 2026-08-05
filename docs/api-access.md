# Accès API — inventaire (Phase 3)

Stratégie realtime MVP : **Pusher** (optionnel) + **polling HTTP** en filet.  
**Socket.io n’est pas utilisé** (retiré des dépendances).

| Route | Méthode | Auth | Règle |
|-------|---------|------|--------|
| `/api/auth/*` | * | — | NextAuth / register public |
| `/api/auth/register` | POST | Non | Création de compte |
| `/api/games?openLobbies=1` | GET | **Oui** | Liste lobbies PvP uniquement (pas de dump live) |
| `/api/games` | POST | Selon mode | Auth si au moins un humain ; démo IA OK anonyme |
| `/api/games/[id]` | GET | Non* | Snapshot par id opaque ; user sans `passwordHash` |
| `/api/games/[id]` | PUT join/input | **Oui** | Participant / siège libre |
| `/api/games/[id]` | PUT finish | Oui si humains | Participant ; IA-only OK anonyme |
| `/api/games/[id]` | DELETE | Oui si humains | Participant ; IA-only OK anonyme |
| `/api/results` | GET | **Oui** | Historique du user connecté |
| `/api/leaderboard` | GET | Non | Top public (username + points) |
| `/api/matchmaking` | GET/POST | **Oui** | File PvP rapide (`join` / `leave` / `ack`) |

\* Connaître l’id de partie suffit pour poller (lien d’invitation). Ne pas lister tous les matchs live.
