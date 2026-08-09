import { NextResponse } from 'next/server'
import { ensureMatchTickerStarted } from '@/lib/server/game-engine/auto-tick'
import { getLiveActivity } from '@/lib/server/games/activity'
import { getAuthSession } from '@/lib/server/session'

export const dynamic = 'force-dynamic'

ensureMatchTickerStarted()

/** GET /api/activity — panneau « En direct » (lobbies / présence si connecté). */
export async function GET() {
  try {
    const session = await getAuthSession()
    const activity = await getLiveActivity(session?.user?.id)
    return NextResponse.json(activity)
  } catch {
    return NextResponse.json(
      { error: 'Impossible de charger l’activité.' },
      { status: 500 }
    )
  }
}
