import { NextResponse } from 'next/server'
import { getAuthSession } from '@/lib/server/session'
import {
  ackMatchmaking,
  getMatchmakingStatus,
  joinMatchmaking,
  leaveMatchmaking,
} from '@/lib/server/games/matchmaking'
import { z } from 'zod'
import { clientIp, rateLimit } from '@/lib/server/http/rate-limit'

export const dynamic = 'force-dynamic'

const bodySchema = z.object({
  action: z.enum(['join', 'leave', 'ack']),
})

/**
 * File d’attente PvP rapide (mémoire process).
 * GET = statut · POST join|leave|ack
 */
export async function GET() {
  try {
    const session = await getAuthSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Connexion requise.' }, { status: 401 })
    }
    return NextResponse.json({
      matchmaking: getMatchmakingStatus(session.user.id),
    })
  } catch {
    return NextResponse.json(
      { error: 'Impossible de lire le matchmaking.' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const session = await getAuthSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Connexion requise.' }, { status: 401 })
    }

    const ip = clientIp(request)
    const limited = rateLimit(`mm:${session.user.id}:${ip}`, 60, 60 * 1000)
    if (!limited.ok) {
      return NextResponse.json(
        { error: 'Trop de requêtes matchmaking.' },
        {
          status: 429,
          headers: { 'Retry-After': String(limited.retryAfterSec) },
        }
      )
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
  } catch {
    return NextResponse.json(
      { error: 'Impossible de traiter le matchmaking.' },
      { status: 500 }
    )
  }
}
