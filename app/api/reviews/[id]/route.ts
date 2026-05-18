import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { reviews } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { getSession } from '@/lib/auth/session'

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }
  const { rating, comment } = body

  if (typeof rating !== 'number' || rating < 1 || rating > 5)
    return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 })

  const existing = await db.select().from(reviews).where(eq(reviews.id, params.id)).limit(1)
  if (existing.length === 0) return NextResponse.json({ error: 'Review not found' }, { status: 404 })
  if (existing[0].userId !== session.user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const updateData: Record<string, any> = { rating, updatedAt: new Date() }
  if (comment !== undefined) updateData.comment = comment === '' ? null : comment

  const result = await db.update(reviews)
    .set(updateData)
    .where(eq(reviews.id, params.id))
    .returning()

  return NextResponse.json(result[0])
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const existing = await db.select().from(reviews).where(eq(reviews.id, params.id)).limit(1)
  if (existing.length === 0) return NextResponse.json({ error: 'Review not found' }, { status: 404 })
  if (existing[0].userId !== session.user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  await db.delete(reviews).where(eq(reviews.id, params.id))
  return new NextResponse(null, { status: 204 })
}
