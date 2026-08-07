import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'

/**
 * Middleware léger :
 * - `/` (landing) et `/play` restent publics
 * - utilisateurs connectés renvoyés hors `/login` et `/register` vers `/play`
 * L’auth stricte des modes de jeu reste côté API + UI.
 */
export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl
    const isAuthPage = pathname === '/login' || pathname === '/register'
    if (isAuthPage && req.nextauth.token) {
      return NextResponse.redirect(new URL('/play', req.url))
    }
    return NextResponse.next()
  },
  {
    callbacks: {
      // Ne bloque aucune page : la démo reste accessible anonymement.
      authorized: () => true,
    },
  }
)

export const config = {
  matcher: ['/login', '/register'],
}
