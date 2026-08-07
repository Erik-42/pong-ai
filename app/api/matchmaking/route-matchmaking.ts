import { NextResponse } from 'next/server'
import { getAuthSession } from '@/lib/server/session'
import {
  ackMatchmaking,
  getMatchmakingStatus,
  joinMatchmaking,
  leaveMatchmaking,
} from '@/lib/server/games/matchmaking'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

const bodySchema = z.object({
  action: z.enum(['join', 'leave', 'ack']),
})

/**
 * File d’attente PvP rapide (mémoire process).
 * GET = statut · POST join|leave|ack
 */
export async function GET() {
  const session = await getAuthSession()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Connexion requise.' }, { status: 401 })
  }
  return NextResponse.json({
    matchmaking: getMatchmakingStatus(session.user.id),
  })
}

export async function POST(request: Request) {
  const session = await getAuthSession()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Connexion requise.' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'JSON invalide.' }, { status: 400 })
  }

  const parsed = bodySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Action invalide.' }, { status: 400 })
  }

  const userId = session.user.id
  if (parsed.data.action === 'leave') {
    return NextResponse.json({
      matchmaking: leaveMatchmaking(userId),
    })
  }
  if (parsed.data.action === 'ack') {
    ackMatchmaking(userId)
    return NextResponse.json({ matchmaking: { state: 'idle' as const } })
  }

  const matchmaking = await joinMatchmaking(userId)
  return NextResponse.json({ matchmaking })
}
