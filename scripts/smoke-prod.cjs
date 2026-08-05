#!/usr/bin/env node
/**
 * Smoke production Pong AI (phase 6).
 *
 * Usage :
 *   BASE_URL=https://pong-ai.basillecorp.dev npm run smoke:prod
 *   BASE_URL=http://127.0.0.1:3010 npm run smoke:prod
 *
 * Vérifie : home, register, login, PvIA create+finish, results, leaderboard, ai/stats.
 * PvP 2 navigateurs reste manuel (voir docs/smoke-prod.md).
 */

const { CookieJar } = require('./_cookie-jar.cjs')

const BASE = (
  process.env.BASE_URL && /^https?:\/\//.test(process.env.BASE_URL)
    ? process.env.BASE_URL
    : 'https://pong-ai.basillecorp.dev'
).replace(/\/$/, '')

let failed = 0

function ok(msg) {
  console.log(`OK  ${msg}`)
}

function fail(msg) {
  console.error(`FAIL: ${msg}`)
  failed += 1
}

async function register(username, email, password) {
  const res = await fetch(`${BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, email, password }),
  })
  const data = await res.json().catch(() => ({}))
  if (![201, 409].includes(res.status)) {
    throw new Error(`register ${res.status} ${JSON.stringify(data)}`)
  }
  return data
}

async function login(jar, email, password) {
  const csrfRes = await jar.fetch(`${BASE}/api/auth/csrf`)
  const { csrfToken } = await csrfRes.json()
  await jar.fetch(`${BASE}/api/auth/callback/credentials`, {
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
  const session = await (await jar.fetch(`${BASE}/api/auth/session`)).json()
  if (!session?.user?.id) {
    throw new Error('session vide après login')
  }
  return session.user
}

async function main() {
  console.log(`Smoke prod → ${BASE}`)

  const home = await fetch(`${BASE}/`, { redirect: 'follow' })
  if (home.ok) ok(`GET / → ${home.status}`)
  else fail(`GET / → ${home.status}`)

  const stamp = String(Date.now()).slice(-8)
  const username = `smk${stamp}`
  const email = `${username}@example.com`
  const password = 'TestPass123!'

  try {
    await register(username, email, password)
    ok(`register ${username}`)
  } catch (e) {
    fail(String(e.message || e))
    console.error(
      '\nAstuce : API 500 souvent = DATABASE_URL / migrations absents sur l’hôte.'
    )
    process.exit(1)
  }

  const jar = new CookieJar()
  let user
  try {
    user = await login(jar, email, password)
    ok(`login user=${user.id}`)
  } catch (e) {
    fail(String(e.message || e))
    process.exit(1)
  }

  const createRes = await jar.fetch(`${BASE}/api/games`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: 'player-vs-ai',
      player1AI: 'player',
      player2AI: 'chaser',
    }),
  })
  const created = await createRes.json().catch(() => ({}))
  if (createRes.status !== 201 || !created?.game?.id) {
    fail(`create PvIA ${createRes.status} ${JSON.stringify(created)}`)
    process.exit(1)
  }
  const gameId = created.game.id
  ok(`create PvIA game=${gameId}`)

  // Accélérer / terminer : attendre finished (moteur serveur) ou forcer finish
  let finished = false
  const deadline = Date.now() + 120_000
  while (Date.now() < deadline) {
    const snap = await fetch(`${BASE}/api/games/${gameId}`, { cache: 'no-store' })
    const data = await snap.json().catch(() => ({}))
    if (data?.liveMatch?.status === 'finished') {
      finished = true
      break
    }
    await new Promise((r) => setTimeout(r, 500))
  }

  if (!finished) {
    const fin = await jar.fetch(`${BASE}/api/games/${gameId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'finish' }),
    })
    if (!fin.ok) {
      fail(`finish forcé ${fin.status}`)
    } else {
      ok('finish forcé (match non terminé naturellement)')
      finished = true
    }
  } else {
    ok('match finished (moteur)')
    await jar.fetch(`${BASE}/api/games/${gameId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'finish' }),
    })
  }

  const results = await jar.fetch(`${BASE}/api/results`)
  const resultsData = await results.json().catch(() => ({}))
  if (results.ok && Array.isArray(resultsData.results)) {
    ok(`results count=${resultsData.results.length}`)
  } else {
    fail(`results ${results.status}`)
  }

  const lb = await fetch(`${BASE}/api/leaderboard`)
  const lbData = await lb.json().catch(() => ({}))
  if (lb.ok && Array.isArray(lbData.leaderboard)) {
    ok(`leaderboard count=${lbData.leaderboard.length}`)
  } else {
    fail(`leaderboard ${lb.status}`)
  }

  const ai = await fetch(`${BASE}/api/ai/stats`)
  const aiData = await ai.json().catch(() => ({}))
  if (ai.ok && aiData.stats) {
    ok('ai/stats OK')
  } else {
    fail(`ai/stats ${ai.status}`)
  }

  console.log(
    '\nManuel restant : PvP 2 navigateurs (créer lobby + rejoindre via lien).'
  )

  if (failed > 0) {
    console.error(`\nSMOKE_PROD_FAIL (${failed})`)
    process.exit(1)
  }
  console.log('\nSMOKE_PROD_OK')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
