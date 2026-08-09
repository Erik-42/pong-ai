import { UserRole } from '@prisma/client'
import { getAuthSession } from '@/lib/server/session'
import { prisma } from '@/lib/server/prisma'

export type AdminGate =
  | { ok: true; adminId: string }
  | { ok: false; status: number; message: string }

/** Session + rôle ADMIN en base (pas seulement le JWT). */
export async function requireAdmin(): Promise<AdminGate> {
  const session = await getAuthSession()
  if (!session?.user?.id) {
    return { ok: false, status: 401, message: 'Connexion requise.' }
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, role: true, blockedAt: true },
  })

  if (!user || user.blockedAt || user.role !== UserRole.ADMIN) {
    return { ok: false, status: 403, message: 'Accès administrateur requis.' }
  }

  return { ok: true, adminId: user.id }
}
