import { NextResponse } from 'next/server'
import { ensureMatchTickerStarted } from '@/lib/server/game-engine/auto-tick'
import { getAuthSession } from '@/lib/server/session'
import {
  createGame,
  listOpenLobbies,
} from '@/lib/server/games/game-service'
import { clientIp, rateLimit } from '@/lib/server/http/rate-limit'

export const dynamic = 'force-dynamic'

ensureMatchTickerStarted()

/**
 * GET /api/games?openLobbies=1 — lobbies PvP (auth requise).
 * Sans query : 400 (pas de dump global des matchs live).
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const openLobbies =
      searchParams.get('openLobbies') === '1' ||
      searchParams.get('lobbies') === '1'

    if (!openLobbies) {
      return NextResponse.json(
        {
          error:
            'Précise openLobbies=1 pour lister les lobbies, ou GET /api/games/[id] pour une partie.',
        },
        { status: 400 }
      )
    }

    const session = await getAuthSession()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Connexion requise pour voir les lobbies.' },
        { status: 401 }
      )
    }

    const result = await listOpenLobbies()
    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.status }
      )
    }

    return NextResponse.json({ lobbies: result.data.lobbies })
  } catch {
    return NextResponse.json(
      { error: 'Impossible de lister les lobbies.' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    ensureMatchTickerStarted()
    const ip = clientIp(request)
    const limited = rateLimit(`games-create:${ip}`, 30, 60 * 1000)
    if (!limited.ok) {
      return NextResponse.json(
        { error: 'Trop de créations de parties. Réessaie plus tard.' },
        {
          status: 429,
          headers: { 'Retry-After': String(limited.retryAfterSec) },
        }
      )
    }

    const session = await getAuthSession()
    const body = await request.json()
    const result = await createGame(body, session?.user?.id)

    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.status }
      )
    }

    return NextResponse.json(
      { game: result.data.game, liveMatch: result.data.liveMatch },
      { status: 201 }
    )
  } catch {
    return NextResponse.json(
      { error: 'Impossible de créer la partie.' },
      { status: 500 }
    )
  }
}
