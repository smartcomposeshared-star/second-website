import { NextResponse } from 'next/server'
import { deleteSession } from '@/lib/auth/session'
import { cookies } from 'next/headers'

export async function POST() {
  await deleteSession()
  const cookieStore = await cookies()
  cookieStore.set('vibesoles_session', '', {
    maxAge: 0,
    path: '/',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  })
  return NextResponse.json({ success: true })
}
