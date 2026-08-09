import { NextResponse } from 'next/server'
import { getAuthSession } from '@/lib/server/session'
import { touchPresence, listOnlineUsers } from '@/lib/server/presence/store'
import { prisma } from '@/lib/server/prisma'
import { clientIp, rateLimit } from '@/lib/server/http/rate-limit'
import { getAdminUserIds, isAdminUserId } from '@/lib/server/admin/is-admin'

export const dynamic = 'force-dynamic'

/**
 * POST /api/presence — heartbeat joueur connecté.
 * GET /api/presence — liste des joueurs en ligne (auth requise).
 * Les comptes admin ne publient pas leur présence.
 */
export async function POST(request: Request) {
  try {
    const session = await getAuthSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Connexion requise.' }, { status: 401 })
    }

    if (await isAdminUserId(session.user.id)) {
      return NextResponse.json({ ok: true, ghost: true })
    }

    const ip = clientIp(request)
    const limited = rateLimit(`presence:${ip}`, 120, 60 * 1000)
    if (!limited.ok) {
      return NextResponse.json(
        { error: 'Trop de requêtes.' },
        {
          status: 429,
          headers: { 'Retry-After': String(limited.retryAfterSec) },
        }
      )
    }

    let username = session.user.name?.trim() || ''
    if (!username) {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { username: true },
      })
      username = user?.username ?? 'Joueur'
    }

    touchPresence(session.user.id, username)
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json(
      { error: 'Impossible de mettre à jour la présence.' },
      { status: 500 }
    )
  }
}

export async function GET() {
  try {
    const session = await getAuthSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Connexion requise.' }, { status: 401 })
    }

    const adminIds = await getAdminUserIds()
    const online = listOnlineUsers()
      .filter((u) => !adminIds.has(u.userId))
      .map((u) => ({
        userId: u.userId,
        username: u.username,
      }))
    return NextResponse.json({ online })
  } catch {
    return NextResponse.json(
      { error: 'Impossible de lister les joueurs en ligne.' },
      { status: 500 }
    )
  }
}
