import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'

/**
 * Middleware :
 * - `/admin` réservé au rôle ADMIN (JWT)
 * - utilisateurs connectés renvoyés hors `/login` et `/register` vers `/play`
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
      authorized: ({ token, req }) => {
        if (req.nextUrl.pathname.startsWith('/admin')) {
          return Boolean(token?.sub) && token?.role === 'ADMIN'
        }
        return true
      },
    },
  }
)

export const config = {
  matcher: ['/login', '/register', '/admin', '/admin/:path*'],
}
