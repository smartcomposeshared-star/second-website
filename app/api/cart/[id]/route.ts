import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { cartItems } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { getSession } from '@/lib/auth/session'

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await db.delete(cartItems).where(and(eq(cartItems.id, params.id), eq(cartItems.userId, session.user.id)))
  return NextResponse.json({ success: true })
}
