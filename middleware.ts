import { NextRequest, NextResponse } from 'next/server'
import { neon } from '@neondatabase/serverless'

const COOKIE_NAME = 'vibesoles_session'
const sql = neon(process.env.DATABASE_URL!)

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  const token = req.cookies.get(COOKIE_NAME)?.value

  const isAccountRoute = pathname.startsWith('/account')
  const isAdminRoute = pathname.startsWith('/admin')

  if (!isAccountRoute && !isAdminRoute) return NextResponse.next()

  if (!token) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  // Verify session in DB
  let result: { id: string; role: string }[] = []
  try {
    const rows = await sql`
      SELECT s.id, u.role FROM sessions s
      JOIN users u ON s.user_id = u.id
      WHERE s.token = ${token} AND s.expires_at > NOW()
      LIMIT 1
    `
    result = rows as { id: string; role: string }[]
  } catch {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  if (result.length === 0) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  if (isAdminRoute && result[0].role !== 'admin') {
    return NextResponse.redirect(new URL('/', req.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/account/:path*', '/admin/:path*'],
}
