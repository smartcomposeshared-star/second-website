import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { otpCodes } from '@/lib/db/schema'
import { eq, and, gt, count } from 'drizzle-orm'
import { generateOTPCode, saveOTP } from '@/lib/auth/otp'
import { sendOTPEmail } from '@/lib/email/resend'

export async function POST(req: NextRequest) {
  const { email } = await req.json()

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Valid email required' }, { status: 400 })
  }

  // Rate limit: max 3 OTPs per email in 15 minutes
  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000)
  const recentCount = await db
    .select({ count: count() })
    .from(otpCodes)
    .where(and(eq(otpCodes.email, email), gt(otpCodes.expiresAt, fifteenMinutesAgo)))

  if (recentCount[0].count >= 3) {
    return NextResponse.json({ error: 'Too many attempts. Try again in 15 minutes.' }, { status: 429 })
  }

  const code = generateOTPCode()
  await saveOTP(email, code)
  await sendOTPEmail(email, code)

  return NextResponse.json({ success: true })
}
