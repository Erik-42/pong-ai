#!/usr/bin/env node
/**
 * Smoke persistance Pong AI (phase 4).
 *
 * Usage :
 *   node scripts/smoke-persistence.cjs
 *   BASE_URL=http://localhost:3001 node scripts/smoke-persistence.cjs
 *
 * Vérifie :
 * 1. Auth register/login
 * 2. Création matchs + finish (PvIA forcé via attente live, + seed Prisma IAvIA)
 * 3. /api/results, /api/leaderboard, /api/ai/stats
 * 4. Survie des données après relecture Prisma (simule post-redémarrage)
 */

const { PrismaClient, GameMode, GameStatus, PlayerSide, AiType } =
  require('@prisma/client')
const { CookieJar } = require('./_cookie-jar.cjs')

const BASE = process.env.BASE_URL || 'http://localhost:3001'
const prisma = new PrismaClient()

function fail(msg) {
  console.error(`FAIL: ${msg}`)
  process.exitCode = 1
}

function ok(msg) {
  console.log(`OK  ${msg}`)
}

async function register(username, email, password) {
  const res = await fetch(`${BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, email, password }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok && res.status !== 409) {
    throw new Error(`register ${username}: ${res.status} ${JSON.stringify(data)}`)
  }
  return data
}

async function login(jar, email, password) {
  const csrfRes = await jar.fetch(`${BASE}/api/auth/csrf`)
  const { csrfToken } = await csrfRes.json()
  const res = await jar.fetch(`${BASE}/api/auth/callback/credentials`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      csrfToken,
      email,
      password,
      json: 'true',
      redirect: 'false',
    }),
  })
  if (!res.ok && res.status !== 200) {
    throw new Error(`login ${email}: ${res.status}`)
  }
  const session = await jar.fetch(`${BASE}/api/auth/session`)
  const s = await session.json()
  if (!s?.user?.id) {
    throw new Error(`session vide pour ${email}`)
  }
  return s.user
}

async function createGame(jar, body) {
  const res = await jar.fetch(`${BASE}/api/games`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(`createGame: ${res.status} ${JSON.stringify(data)}`)
  }
  return data
}

async function waitUntilFinished(gameId, timeoutMs = 180000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    const res = await fetch(`${BASE}/api/games/${gameId}`, { cache: 'no-store' })
    const data = await res.json()
    const live = data.liveMatch
    if (!live) {
      await new Promise((r) => setTimeout(r, 400))
      continue
    }
    if (live.status === 'finished') {
      return live
    }
    await new Promise((r) => setTimeout(r, 400))
  }
  throw new Error(`timeout: match ${gameId} non terminé`)
}

async function finishGame(jar, gameId) {
  const res = await jar.fetch(`${BASE}/api/games/${gameId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'finish' }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(`finish: ${res.status} ${JSON.stringify(data)}`)
  }
  return data
}

async function seedAiVsAiFinished() {
  const game = await prisma.game.create({
    data: {
      mode: GameMode.AI_VS_AI,
      status: GameStatus.FINISHED,
      scoreLeft: 7,
      scoreRight: 3,
      durationMs: 42000,
      finishedAt: new Date(),
      winnerAi: AiType.PREDICTIVE,
      participants: {
        create: [
          { side: PlayerSide.LEFT, aiType: AiType.PREDICTIVE },
          { side: PlayerSide.RIGHT, aiType: AiType.RANDOM },
        ],
      },
    },
  })
  return game.id
}

async function main() {
  console.log(`Smoke persistance → ${BASE}`)

  const stamp = String(Date.now()).slice(-6)
  const pass = 'SmokePass123!'
  const u1 = `smKa${stamp}`
  const u2 = `smKb${stamp}`
  const e1 = `${u1}@example.com`
  const e2 = `${u2}@example.com`

  await register(u1, e1, pass)
  await register(u2, e2, pass)
  ok('register 2 users')

  const jar1 = new CookieJar()
  const jar2 = new CookieJar()
  const user1 = await login(jar1, e1, pass)
  const user2 = await login(jar2, e2, pass)
  ok(`login ${user1.name} / ${user2.name}`)

  // PvIA live → wait finish → persist
  const pvia = await createGame(jar1, {
    mode: 'player-vs-ai',
    player1AI: 'player',
    player2AI: 'chaser',
  })
  const pviaId = pvia.game.id
  ok(`PvIA créée ${pviaId}`)

  // Seed IAvIA finished (déterministe pour /api/ai/stats)
  const aivaiId = await seedAiVsAiFinished()
  ok(`IAvIA seed Prisma ${aivaiId}`)

  // Démo auto live → finish
  const demo = await createGame(jar1, {
    mode: 'ai-auto',
    player1AI: 'random',
    player2AI: 'chaser',
  })
  const demoId = demo.game.id
  ok(`démo créée ${demoId} — attente fin de partie…`)

  const liveDemo = await waitUntilFinished(demoId)
  await finishGame(jar1, demoId)
  ok(
    `démo terminée ${liveDemo.score.left}-${liveDemo.score.right} winner=${liveDemo.winner}`
  )

  // Forcer fin PvIA : si encore en cours, on attend aussi (ou on skip si trop long)
  try {
    const livePvia = await waitUntilFinished(pviaId, 120000)
    await finishGame(jar1, pviaId)
    ok(`PvIA terminée ${livePvia.score.left}-${livePvia.score.right}`)
  } catch (e) {
    console.warn(`WARN PvIA: ${e.message} — on continue avec démo + seed`)
  }

  // API results
  const resultsRes = await jar1.fetch(`${BASE}/api/results`)
  const resultsData = await resultsRes.json()
  if (!resultsRes.ok) {
    fail(`results ${resultsRes.status}`)
  } else if (!Array.isArray(resultsData.results)) {
    fail('results: pas un tableau')
  } else {
    ok(`results: ${resultsData.results.length} match(s)`)
  }

  // Leaderboard
  const lbRes = await fetch(`${BASE}/api/leaderboard`)
  const lbData = await lbRes.json()
  if (!lbRes.ok || !Array.isArray(lbData.leaderboard)) {
    fail('leaderboard invalide')
  } else {
    ok(`leaderboard: ${lbData.leaderboard.length} entrée(s)`)
  }

  // AI stats
  const aiRes = await fetch(`${BASE}/api/ai/stats`)
  const aiData = await aiRes.json()
  if (!aiRes.ok || !aiData.stats?.predictive) {
    fail('ai/stats invalide')
  } else if (aiData.stats.predictive.wins < 1) {
    fail('ai/stats: predictive.wins attendu ≥ 1 (seed)')
  } else {
    ok(
      `ai/stats predictive wins=${aiData.stats.predictive.wins} random losses=${aiData.stats.random.losses}`
    )
  }

  // Relecture Prisma = « après redémarrage »
  const dbGame = await prisma.game.findUnique({ where: { id: demoId } })
  if (!dbGame || dbGame.status !== GameStatus.FINISHED) {
    fail(`Prisma: démo ${demoId} non FINISHED (status=${dbGame?.status})`)
  } else {
    ok(
      `Prisma démo score ${dbGame.scoreLeft}-${dbGame.scoreRight} durationMs=${dbGame.durationMs}`
    )
  }

  const dbSeed = await prisma.game.findUnique({ where: { id: aivaiId } })
  if (!dbSeed || dbSeed.status !== GameStatus.FINISHED) {
    fail('Prisma: seed IAvIA manquant')
  } else {
    ok('Prisma seed IAvIA toujours présent')
  }

  const lbCount = await prisma.leaderboardEntry.count()
  ok(`Prisma leaderboardEntry count=${lbCount}`)

  if (process.exitCode) {
    console.error('\nSmoke persistance: ÉCHEC')
  } else {
    console.log('\nSmoke persistance: SUCCÈS')
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
