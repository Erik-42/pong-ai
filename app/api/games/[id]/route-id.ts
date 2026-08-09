import { NextResponse } from 'next/server'
import { ensureMatchTickerStarted } from '@/lib/server/game-engine/auto-tick'
import { getAuthSession } from '@/lib/server/session'
import {
  deleteGame,
  getGameById,
  updateGame,
} from '@/lib/server/games/game-service'

export const dynamic = 'force-dynamic'

/** Snapshot live : id opaque (UUID) ; pas de passwordHash dans la réponse. */
export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  // Relance le ticker si le heartbeat est mort (HMR / next dev).
  ensureMatchTickerStarted()
  const result = await getGameById(params.id)
  if (!result.ok) {
    return NextResponse.json(
      { error: result.message },
      { status: result.status }
    )
  }

  return NextResponse.json({
    game: result.data.game,
    liveMatch: result.data.liveMatch,
  })
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    // Relance le ticker si le heartbeat est mort (HMR / next dev).
    ensureMatchTickerStarted()
    const session = await getAuthSession()
    const body = await request.json()
    const result = await updateGame(params.id, body, session?.user?.id)

    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.status }
      )
    }

    return NextResponse.json({
      gameId: params.id,
      match: result.data.match,
    })
  } catch {
    return NextResponse.json(
      { error: 'Impossible de mettre à jour la partie.' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getAuthSession()
  const result = await deleteGame(params.id, session?.user?.id)
  if (!result.ok) {
    return NextResponse.json(
      { error: result.message },
      { status: result.status }
    )
  }

  return NextResponse.json({ message: result.data.message })
}
