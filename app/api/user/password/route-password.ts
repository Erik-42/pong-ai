import { compare, hash } from 'bcryptjs'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/server/prisma'
import { getAuthSession } from '@/lib/server/session'

export const dynamic = 'force-dynamic'

const passwordSchema = z.object({
  currentPassword: z.string().min(8),
  newPassword: z.string().min(8),
})

/**
 * POST /api/user/password — changer le mot de passe.
 */
export async function POST(request: Request) {
  const session = await getAuthSession()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Connexion requise.' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide.' }, { status: 400 })
  }

  const parsed = passwordSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Mot de passe invalide (8 caractères minimum).' },
      { status: 400 }
    )
  }

  const { currentPassword, newPassword } = parsed.data
  if (currentPassword === newPassword) {
    return NextResponse.json(
      { error: 'Le nouveau mot de passe doit être différent.' },
      { status: 400 }
    )
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { passwordHash: true },
  })

  if (!user) {
    return NextResponse.json({ error: 'Utilisateur introuvable.' }, { status: 404 })
  }

  const valid = await compare(currentPassword, user.passwordHash)
  if (!valid) {
    return NextResponse.json(
      { error: 'Mot de passe actuel incorrect.' },
      { status: 403 }
    )
  }

  const passwordHash = await hash(newPassword, 10)
  await prisma.user.update({
    where: { id: session.user.id },
    data: { passwordHash },
  })

  return NextResponse.json({ ok: true })
}
