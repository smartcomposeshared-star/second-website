import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { users, otpCodes } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { verifyOTP } from '@/lib/auth/otp'
import { createSession } from '@/lib/auth/session'
import { cookies } from 'next/headers'

const COOKIE_NAME = 'vibesoles_session'
const SESSION_DAYS = 30

export async function POST(req: NextRequest) {
  const { email, code } = await req.json()

  if (!email || !code) {
    return NextResponse.json({ error: 'Email and code required' }, { status: 400 })
  }

  const valid = await verifyOTP(email, code)
  if (!valid) {
    // Invalidate all active OTPs for this email on wrong attempt (prevent brute-force)
    await db.update(otpCodes).set({ used: true }).where(
      and(eq(otpCodes.email, email), eq(otpCodes.used, false))
    )
    return NextResponse.json({ error: 'Invalid or expired code' }, { status: 401 })
  }

  // Upsert user — insert or ignore on conflict, then fetch
  await db.insert(users).values({ email }).onConflictDoNothing()
  const user = await db.select().from(users).where(eq(users.email, email)).limit(1)

  const token = await createSession(user[0].id)

  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
    path: '/',
  })

  return NextResponse.json({ success: true, role: user[0].role })
}
