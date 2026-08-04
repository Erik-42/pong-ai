import { NextResponse } from 'next/server'
import { ensureMatchTickerStarted } from '@/lib/server/game-engine/auto-tick'
import { getAuthSession } from '@/lib/server/session'
import {
  createGame,
  listGames,
} from '@/lib/server/games/game-service'

export const dynamic = 'force-dynamic'

ensureMatchTickerStarted()

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const openLobbies =
    searchParams.get('openLobbies') === '1' ||
    searchParams.get('lobbies') === '1'

  const result = await listGames({ openLobbies })
  if (!result.ok) {
    return NextResponse.json(
      { error: result.message },
      { status: result.status }
    )
  }

  return NextResponse.json({
    games: result.data.games,
    liveMatches: result.data.liveMatches,
    lobbies: result.data.lobbies,
  })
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
