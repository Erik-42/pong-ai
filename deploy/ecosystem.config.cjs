/**
 * PM2 — un seul worker (état live en mémoire).
 * Usage : pm2 start deploy/ecosystem.config.cjs
 */
module.exports = {
  apps: [
    {
      name: 'pong-ai',
      cwd: '/opt/pong-ai',
      script: 'node_modules/next/dist/bin/next',
      args: 'start',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 3010,
      },
      max_memory_restart: '512M',
      time: true,
    },
  ],
}
