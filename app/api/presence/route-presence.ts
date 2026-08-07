import { NextResponse } from 'next/server'
import { getAuthSession } from '@/lib/server/session'
import { touchPresence, listOnlineUsers } from '@/lib/server/presence/store'
import { prisma } from '@/lib/server/prisma'

export const dynamic = 'force-dynamic'

/**
 * POST /api/presence — heartbeat joueur connecté.
 * GET /api/presence — liste des joueurs en ligne.
 */
export async function POST() {
  const session = await getAuthSession()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Connexion requise.' }, { status: 401 })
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
}

export async function GET() {
  const online = listOnlineUsers().map((u) => ({
    userId: u.userId,
    username: u.username,
  }))
  return NextResponse.json({ online })
}
