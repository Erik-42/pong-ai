import { NextResponse } from 'next/server'
import { UserRole } from '@prisma/client'
import { prisma } from '@/lib/server/prisma'
import { requireAdmin } from '@/lib/server/admin/require-admin'
import { clientIp, rateLimit } from '@/lib/server/http/rate-limit'

export const dynamic = 'force-dynamic'

/** GET /api/admin/users — liste des comptes (admin). */
export async function GET(request: Request) {
  try {
    const gate = await requireAdmin()
    if (!gate.ok) {
      return NextResponse.json(
        { error: gate.message },
        { status: gate.status }
      )
    }

    const ip = clientIp(request)
    const limited = rateLimit(`admin-users:${gate.adminId}:${ip}`, 60, 60 * 1000)
    if (!limited.ok) {
      return NextResponse.json(
        { error: 'Trop de requêtes.' },
        {
          status: 429,
          headers: { 'Retry-After': String(limited.retryAfterSec) },
        }
      )
    }

    const { searchParams } = new URL(request.url)
    const q = searchParams.get('q')?.trim().slice(0, 80) || ''

    const users = await prisma.user.findMany({
      where: q
        ? {
            OR: [
              { username: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        blockedAt: true,
        createdAt: true,
        leaderboard: {
          select: { points: true, wins: true, losses: true },
        },
      },
    })

    return NextResponse.json({
      users: users.map((u) => ({
        id: u.id,
        username: u.username,
        email: u.email,
        role: u.role,
        blocked: Boolean(u.blockedAt),
        blockedAt: u.blockedAt?.toISOString() ?? null,
        createdAt: u.createdAt.toISOString(),
        points: u.leaderboard?.points ?? 0,
        wins: u.leaderboard?.wins ?? 0,
        losses: u.leaderboard?.losses ?? 0,
        isSelf: u.id === gate.adminId,
        isAdmin: u.role === UserRole.ADMIN,
      })),
    })
  } catch {
    return NextResponse.json(
      { error: 'Impossible de lister les comptes.' },
      { status: 500 }
    )
  }
}
