import { describe, expect, it, beforeAll } from 'vitest'

const BASE =
  process.env.BASE_URL && /^https?:\/\//.test(process.env.BASE_URL)
    ? process.env.BASE_URL
    : 'http://localhost:3001'

class CookieJar {
  cookies = new Map<string, string>()

  async fetch(url: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers || {})
    if (this.cookies.size > 0) {
      headers.set(
        'cookie',
        [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join('; ')
      )
    }
    const res = await fetch(url, { ...init, headers })
    const raw =
      typeof res.headers.getSetCookie === 'function'
        ? res.headers.getSetCookie()
        : []
    const setCookie =
      raw.length > 0
        ? raw
        : res.headers.get('set-cookie')
          ? [res.headers.get('set-cookie')!]
          : []
    for (const line of setCookie) {
      const part = line.split(';')[0]
      const eq = part.indexOf('=')
      if (eq === -1) continue
      this.cookies.set(part.slice(0, eq).trim(), part.slice(eq + 1).trim())
    }
    return res
  }
}

async function serverUp() {
  try {
    const res = await fetch(BASE, { signal: AbortSignal.timeout(3000) })
    return res.ok || res.status === 404
  } catch {
    return false
  }
}

describe('API flow (intégration)', () => {
  let available = false

  beforeAll(async () => {
    available = await serverUp()
    if (!available) {
      console.warn(
        `[skip] serveur indisponible sur ${BASE} — lance \`npm run dev\` pour ces tests`
      )
    }
  })

  it('register → login → create → input → finish (ai-auto)', async ({ skip }) => {
    if (!available) {
      skip()
    }

    const stamp = String(Date.now()).slice(-6)
    const username = `tApi${stamp}`
    const email = `${username}@example.com`
    const password = 'TestPass123!'

    const reg = await fetch(`${BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password }),
    })
    expect([201, 409]).toContain(reg.status)

    const jar = new CookieJar()
    const csrfRes = await jar.fetch(`${BASE}/api/auth/csrf`)
    const { csrfToken } = (await csrfRes.json()) as { csrfToken: string }
    const loginRes = await jar.fetch(`${BASE}/api/auth/callback/credentials`, {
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
    expect(loginRes.ok).toBe(true)

    const sessionRes = await jar.fetch(`${BASE}/api/auth/session`)
    const session = (await sessionRes.json()) as { user?: { id?: string } }
    expect(session.user?.id).toBeTruthy()

    const createRes = await jar.fetch(`${BASE}/api/games`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'ai-auto',
        player1AI: 'random',
        player2AI: 'chaser',
      }),
    })
    expect(createRes.status).toBe(201)
    const created = (await createRes.json()) as { game: { id: string } }
    const gameId = created.game.id

    // Attendre fin de partie (moteur serveur)
    let finished = false
    const deadline = Date.now() + 90_000
    while (Date.now() < deadline) {
      const snap = await fetch(`${BASE}/api/games/${gameId}`, {
        cache: 'no-store',
      })
      const data = (await snap.json()) as {
        liveMatch?: { status: string; score: { left: number; right: number } }
      }
      if (data.liveMatch?.status === 'finished') {
        finished = true
        expect(
          data.liveMatch.score.left + data.liveMatch.score.right
        ).toBeGreaterThanOrEqual(10)
        break
      }
      await new Promise((r) => setTimeout(r, 400))
    }
    expect(finished).toBe(true)

    const finishRes = await jar.fetch(`${BASE}/api/games/${gameId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'finish' }),
    })
    expect(finishRes.ok).toBe(true)

    // Input sur match fini / IA-only : créer PvIA pour tester input
    const pviaRes = await jar.fetch(`${BASE}/api/games`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'player-vs-ai',
        player1AI: 'player',
        player2AI: 'chaser',
      }),
    })
    expect(pviaRes.status).toBe(201)
    const pvia = (await pviaRes.json()) as { game: { id: string } }
    const inputRes = await jar.fetch(`${BASE}/api/games/${pvia.game.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'input',
        side: 'left',
        up: true,
        down: false,
      }),
    })
    expect(inputRes.ok).toBe(true)
    const inputData = (await inputRes.json()) as {
      match: { inputs: { left: { up: boolean } } }
    }
    expect(inputData.match.inputs.left.up).toBe(true)
  })

  it('refuse lobbies sans auth', async ({ skip }) => {
    if (!available) {
      skip()
    }
    const res = await fetch(`${BASE}/api/games?openLobbies=1`)
    expect(res.status).toBe(401)
  })
})
