import { prisma } from '@/lib/server/prisma'

let cachedAdminIds: { at: number; ids: Set<string> } | null = null
const CACHE_MS = 30_000

/** IDs des comptes ADMIN (cache court). */
export async function getAdminUserIds(): Promise<Set<string>> {
  const now = Date.now()
  if (cachedAdminIds && now - cachedAdminIds.at < CACHE_MS) {
    return cachedAdminIds.ids
  }
  const rows = await prisma.user.findMany({
    where: { role: 'ADMIN' },
    select: { id: true },
  })
  const ids = new Set(rows.map((r) => r.id))
  cachedAdminIds = { at: now, ids }
  return ids
}

export async function isAdminUserId(
  userId: string | null | undefined
): Promise<boolean> {
  if (!userId) return false
  const ids = await getAdminUserIds()
  return ids.has(userId)
}

export function invalidateAdminIdCache() {
  cachedAdminIds = null
}
