import { NextResponse } from 'next/server'
import { deleteSession } from '@/lib/auth/session'
import { cookies } from 'next/headers'

export async function POST() {
  await deleteSession()
  const cookieStore = await cookies()
  cookieStore.set('vibesoles_session', '', { maxAge: 0, path: '/' })
  return NextResponse.json({ success: true })
}
