import { hash } from 'bcryptjs'
import { UserRole } from '@prisma/client'
import { prisma } from '@/lib/server/prisma'

/**
 * Crée ou met à jour le compte admin depuis ADMIN_EMAIL / ADMIN_PASSWORD.
 * À lancer via `npm run admin:ensure` (jamais exposé en API publique).
 */
export async function ensureAdminFromEnv(): Promise<{
  email: string
  created: boolean
  updated: boolean
}> {
  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim()
  const password = process.env.ADMIN_PASSWORD?.trim()

  if (!email || !password) {
    throw new Error(
      'ADMIN_EMAIL et ADMIN_PASSWORD sont requis dans l’environnement.'
    )
  }
  if (password.length < 8 || password.length > 128) {
    throw new Error('ADMIN_PASSWORD doit faire entre 8 et 128 caractères.')
  }

  const passwordHash = await hash(password, 12)
  const existing = await prisma.user.findUnique({ where: { email } })

  if (!existing) {
    const usernameBase = email.split('@')[0]?.slice(0, 16) || 'admin'
    let username = usernameBase.length >= 3 ? usernameBase : 'admin'
    const taken = await prisma.user.findUnique({ where: { username } })
    if (taken) {
      username = `admin${Date.now().toString(36).slice(-4)}`
    }

    await prisma.user.create({
      data: {
        email,
        username,
        passwordHash,
        role: UserRole.ADMIN,
        blockedAt: null,
      },
    })
    return { email, created: true, updated: false }
  }

  await prisma.user.update({
    where: { id: existing.id },
    data: {
      passwordHash,
      role: UserRole.ADMIN,
      blockedAt: null,
    },
  })
  return { email, created: false, updated: true }
}
