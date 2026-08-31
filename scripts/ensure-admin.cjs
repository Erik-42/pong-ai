#!/usr/bin/env node
/**
 * Crée / met à jour le compte administrateur depuis .env
 *
 * Requis dans l’environnement (ou .env à la racine) :
 *   ADMIN_EMAIL=admin@example.com
 *   ADMIN_PASSWORD=mot-de-passe-fort
 *   DATABASE_URL=...
 *
 * Usage : npm run admin:ensure
 */

const fs = require('fs')
const path = require('path')
const { PrismaClient, UserRole } = require('@prisma/client')
const { hash } = require('bcryptjs')

function loadDotEnv() {
  const envPath = path.join(__dirname, '..', '.env')
  if (!fs.existsSync(envPath)) {
    return
  }
  const text = fs.readFileSync(envPath, 'utf8')
  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq <= 0) continue
    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (process.env[key] === undefined) {
      process.env[key] = value
    }
  }
}

async function main() {
  loadDotEnv()

  const email = (process.env.ADMIN_EMAIL || '').toLowerCase().trim()
  const password = (process.env.ADMIN_PASSWORD || '').trim()

  if (!email || !password) {
    console.error('ADMIN_EMAIL et ADMIN_PASSWORD sont requis.')
    process.exit(1)
  }
  if (password.length < 8 || password.length > 128) {
    console.error('ADMIN_PASSWORD doit faire entre 8 et 128 caractères.')
    process.exit(1)
  }
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL manquant.')
    process.exit(1)
  }

  const prisma = new PrismaClient()
  try {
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
      console.log(`OK  compte admin créé : ${email} (${username})`)
    } else {
      await prisma.user.update({
        where: { id: existing.id },
        data: {
          passwordHash,
          role: UserRole.ADMIN,
          blockedAt: null,
        },
      })
      console.log(`OK  compte admin mis à jour : ${email}`)
    }
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
