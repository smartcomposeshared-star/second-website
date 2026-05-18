import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { reviews, users, products } from '@/lib/db/schema'
import { eq, desc } from 'drizzle-orm'
import { getSession } from '@/lib/auth/session'

export async function GET(req: NextRequest) {
  const productId = req.nextUrl.searchParams.get('productId')
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })

  const result = await db
    .select({
      id: reviews.id,
      productId: reviews.productId,
      userId: reviews.userId,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      updatedAt: reviews.updatedAt,
      userEmail: users.email,
    })
    .from(reviews)
    .innerJoin(users, eq(reviews.userId, users.id))
    .where(eq(reviews.productId, productId))
    .orderBy(desc(reviews.createdAt))

  return NextResponse.json(result)
}

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }
  const { productId, rating, comment } = body

  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })
  if (typeof rating !== 'number' || rating < 1 || rating > 5)
    return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 })

  const product = await db.select({ id: products.id }).from(products).where(eq(products.id, productId)).limit(1)
  if (product.length === 0) return NextResponse.json({ error: 'Product not found' }, { status: 404 })

  try {
    const result = await db.insert(reviews).values({
      productId,
      userId: session.user.id,
      rating,
      comment: comment ?? null,
    }).returning()
    return NextResponse.json(result[0], { status: 201 })
  } catch (err: any) {
    if (err.code === '23505') {
      return NextResponse.json({ error: 'You have already reviewed this product' }, { status: 409 })
    }
    console.error('Review creation error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
