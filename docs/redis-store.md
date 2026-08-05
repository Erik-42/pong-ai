# Store Redis (multi-workers) — phase 7

## Pourquoi

L’état live des matchs (`matchStore`) et la file matchmaking vivent **en mémoire Node**.  
Avec plusieurs instances (`pm2 -i N`, plusieurs containers), les joueurs ne partagent plus le même état.

## MVP actuel

- **1 process** Node (`instances: 1` dans `deploy/ecosystem.config.cjs`)
- Polling + Pusher optionnel suffisent

## Cible Redis (hors MVP, design)

| Clé | Contenu |
|-----|---------|
| `pong:match:{id}` | Snapshot JSON `MatchRuntimeState` + TTL |
| `pong:queue` | Liste ordonnée userId (ZSET score = timestamp) |
| `pong:matched:{userId}` | `gameId` temporaire |

Pub/sub `pong:match:{id}` pour remplacer / compléter Pusher en cluster.

## Étapes d’implémentation suggérées

1. Interface `MatchStore` (mémoire | Redis)
2. Adapter Redis (`ioredis`) derrière `MATCH_STORE=redis` + `REDIS_URL`
3. Garder le store mémoire par défaut
4. Tests d’intégration 2 process + Redis

Ne pas activer Redis tant que le produit tourne sur **un seul** worker.
