import { randomBytes } from 'crypto'
import { hash } from 'bcryptjs'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/server/prisma'
import { requireAdmin } from '@/lib/server/admin/require-admin'
import { purgeUserRuntime } from '@/lib/server/admin/purge-user-runtime'
import { clientIp, rateLimit } from '@/lib/server/http/rate-limit'
import type { IdRouteParams } from '@/lib/server/http/route-params'

export const dynamic = 'force-dynamic'

const patchSchema = z.object({
  action: z.enum(['block', 'unblock']),
})

const resetSchema = z.object({
  action: z.literal('reset-password'),
  /** Mot de passe fourni ; sinon généré côté serveur. */
  newPassword: z.string().min(8).max(128).optional(),
})

type RouteParams = IdRouteParams

async function loadTarget(id: string, adminId: string) {
  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true, username: true, email: true },
  })
  if (!target) {
    return { error: NextResponse.json({ error: 'Compte introuvable.' }, { status: 404 }) }
  }
  if (target.id === adminId) {
    return {
      error: NextResponse.json(
        { error: 'Action interdite sur ton propre compte admin.' },
        { status: 400 }
      ),
    }
  }
  if (target.role === 'ADMIN') {
    return {
      error: NextResponse.json(
        { error: 'Les comptes administrateur ne sont pas modifiables ici.' },
        { status: 403 }
      ),
    }
  }
  return { target }
}

/** PATCH /api/admin/users/[id] — bloquer / débloquer. */
export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params
    const gate = await requireAdmin()
    if (!gate.ok) {
      return NextResponse.json(
        { error: gate.message },
        { status: gate.status }
      )
    }

    const ip = clientIp(request)
    const limited = rateLimit(`admin-patch:${gate.adminId}:${ip}`, 30, 60 * 1000)
    if (!limited.ok) {
      return NextResponse.json(
        { error: 'Trop de requêtes.' },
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
      return NextResponse.json({ error: 'Corps JSON invalide.' }, { status: 400 })
    }

    const parsed = patchSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Action invalide.' }, { status: 400 })
    }

    const loaded = await loadTarget(id, gate.adminId)
    if ('error' in loaded && loaded.error) {
      return loaded.error
    }
    const target = loaded.target!

    if (parsed.data.action === 'block') {
      await prisma.user.update({
        where: { id: target.id },
        data: { blockedAt: new Date() },
      })
      purgeUserRuntime(target.id)
      return NextResponse.json({ ok: true, blocked: true })
    }

    await prisma.user.update({
      where: { id: target.id },
      data: { blockedAt: null },
    })
    return NextResponse.json({ ok: true, blocked: false })
  } catch {
    return NextResponse.json(
      { error: 'Impossible de mettre à jour le compte.' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/admin/users/[id] — réinitialiser le mot de passe.
 * Body : { action: "reset-password", newPassword?: string }
 */
export async function POST(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params
    const gate = await requireAdmin()
    if (!gate.ok) {
      return NextResponse.json(
        { error: gate.message },
        { status: gate.status }
      )
    }

    const ip = clientIp(request)
    const limited = rateLimit(`admin-reset:${gate.adminId}:${ip}`, 20, 60 * 1000)
    if (!limited.ok) {
      return NextResponse.json(
        { error: 'Trop de requêtes.' },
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
      return NextResponse.json({ error: 'Corps JSON invalide.' }, { status: 400 })
    }

    const parsed = resetSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Action invalide.' }, { status: 400 })
    }

    const loaded = await loadTarget(id, gate.adminId)
    if ('error' in loaded && loaded.error) {
      return loaded.error
    }
    const target = loaded.target!

    const temporaryPassword =
      parsed.data.newPassword ??
      randomBytes(12).toString('base64url').slice(0, 16)

    const passwordHash = await hash(temporaryPassword, 12)
    await prisma.user.update({
      where: { id: target.id },
      data: { passwordHash },
    })

    return NextResponse.json({
      ok: true,
      username: target.username,
      email: target.email,
      temporaryPassword,
    })
  } catch {
    return NextResponse.json(
      { error: 'Impossible de réinitialiser le mot de passe.' },
      { status: 500 }
    )
  }
}

/** DELETE /api/admin/users/[id] — suppression définitive. */
export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params
    const gate = await requireAdmin()
    if (!gate.ok) {
      return NextResponse.json(
        { error: gate.message },
        { status: gate.status }
      )
    }

    const ip = clientIp(request)
    const limited = rateLimit(`admin-del:${gate.adminId}:${ip}`, 20, 60 * 1000)
    if (!limited.ok) {
      return NextResponse.json(
        { error: 'Trop de requêtes.' },
        {
          status: 429,
          headers: { 'Retry-After': String(limited.retryAfterSec) },
        }
      )
    }

    const loaded = await loadTarget(id, gate.adminId)
    if ('error' in loaded && loaded.error) {
      return loaded.error
    }
    const target = loaded.target!

    purgeUserRuntime(target.id)
    await prisma.user.delete({ where: { id: target.id } })

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json(
      { error: 'Impossible de supprimer le compte.' },
      { status: 500 }
    )
  }
}
