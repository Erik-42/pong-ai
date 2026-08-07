import { NextResponse } from 'next/server'
import { ensureMatchTickerStarted } from '@/lib/server/game-engine/auto-tick'
import { getAuthSession } from '@/lib/server/session'
import {
  createGame,
  listOpenLobbies,
} from '@/lib/server/games/game-service'

export const dynamic = 'force-dynamic'

ensureMatchTickerStarted()

/**
 * GET /api/games?openLobbies=1 — lobbies PvP (auth requise).
 * Sans query : 400 (pas de dump global des matchs live).
 */
export async function GET(request: Request) {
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
}

export async function POST(request: Request) {
  try {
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
