import { NextResponse } from 'next/server'
import { ensureMatchTickerStarted } from '@/lib/server/game-engine/auto-tick'
import { getAuthSession } from '@/lib/server/session'
import {
  deleteGame,
  getGameById,
  updateGame,
} from '@/lib/server/games/game-service'
import type { IdRouteParams } from '@/lib/server/http/route-params'

export const dynamic = 'force-dynamic'

function isHumanMatch(live: {
  left: { kind: string; userId?: string | null }
  right: { kind: string; userId?: string | null }
}) {
  return live.left.kind === 'human' || live.right.kind === 'human'
}

function isParticipant(
  live: {
    left: { userId?: string | null }
    right: { userId?: string | null }
  },
  userId: string
) {
  return live.left.userId === userId || live.right.userId === userId
}

/** Snapshot live — parties avec humains : réservées aux participants. */
export async function GET(
  _request: Request,
  { params }: IdRouteParams
) {
  try {
    const { id } = await params
    ensureMatchTickerStarted()
    const session = await getAuthSession()
    const result = await getGameById(id)
    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.status }
      )
    }

    const live = result.data.liveMatch
    if (live && isHumanMatch(live)) {
      const uid = session?.user?.id
      if (!uid || !isParticipant(live, uid)) {
        return NextResponse.json(
          { error: 'Match réservé aux participants.' },
          { status: 403 }
        )
      }
    }

    return NextResponse.json({
      game: result.data.game,
      liveMatch: live,
    })
  } catch {
    return NextResponse.json(
      { error: 'Impossible de charger la partie.' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: Request,
  { params }: IdRouteParams
) {
  try {
    const { id } = await params
    ensureMatchTickerStarted()
    const session = await getAuthSession()
    const body = await request.json()
    const result = await updateGame(id, body, session?.user?.id)

    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.status }
      )
    }

    return NextResponse.json({
      gameId: id,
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
  { params }: IdRouteParams
) {
  try {
    const { id } = await params
    const session = await getAuthSession()
    const result = await deleteGame(id, session?.user?.id)
    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.status }
      )
    }

    return NextResponse.json({ message: result.data.message })
  } catch {
    return NextResponse.json(
      { error: 'Impossible de supprimer la partie.' },
      { status: 500 }
    )
  }
}
