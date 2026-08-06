import { NextResponse } from 'next/server'
import { ensureMatchTickerStarted } from '@/lib/server/game-engine/auto-tick'
import { getLiveActivity } from '@/lib/server/games/activity'

export const dynamic = 'force-dynamic'

ensureMatchTickerStarted()

/**
 * GET /api/activity — parties en cours, en attente, joueurs connectés.
 */
export async function GET() {
  try {
    const activity = await getLiveActivity()
    return NextResponse.json(activity)
  } catch {
    return NextResponse.json(
      { error: 'Impossible de charger l’activité.' },
      { status: 500 }
    )
  }
}
