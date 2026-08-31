/**
 * PM2 — un seul worker (état live en mémoire).
 * Usage (sur le VPS) :
 *   cd ~/pong-ai && PORT=3010 pm2 start deploy/ecosystem.config.cjs
 * Ou fallback simple :
 *   cd ~/pong-ai && PORT=3010 pm2 start npm --name pong-ai -- start
 *
 * Adapter `cwd` au chemin réel de l’app si besoin.
 */
module.exports = {
  apps: [
    {
      name: 'pong-ai',
      cwd: process.env.PONG_AI_DIR || '/home/leonard/pong-ai',
      script: 'npm',
      args: 'run start',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: process.env.PORT || 3010,
      },
      max_memory_restart: '512M',
      time: true,
    },
  ],
}
