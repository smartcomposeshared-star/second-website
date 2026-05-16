import crypto from 'crypto'
import { db } from '@/lib/db'
import { otpCodes } from '@/lib/db/schema'
import { eq, and, gt } from 'drizzle-orm'

export function generateOTPCode(): string {
  return crypto.randomInt(100000, 1000000).toString()
}

export async function saveOTP(email: string, code: string): Promise<void> {
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
  await db.insert(otpCodes).values({ email, code, expiresAt, used: false })
}

export async function verifyOTP(email: string, code: string): Promise<boolean> {
  const now = new Date()
  const result = await db
    .select()
    .from(otpCodes)
    .where(
      and(
        eq(otpCodes.email, email),
        eq(otpCodes.code, code),
        eq(otpCodes.used, false),
        gt(otpCodes.expiresAt, now)
      )
    )
    .limit(1)

  if (result.length === 0) return false

  await db.update(otpCodes).set({ used: true }).where(eq(otpCodes.id, result[0].id))
  return true
}
