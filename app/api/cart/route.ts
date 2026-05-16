import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { cartItems, products } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { getSession } from '@/lib/auth/session'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const items = await db
    .select({
      id: cartItems.id,
      size: cartItems.size,
      quantity: cartItems.quantity,
      product: {
        id: products.id,
        name: products.name,
        slug: products.slug,
        price: products.price,
        images: products.images,
        sizes: products.sizes,
      },
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .where(eq(cartItems.userId, session.user.id))

  return NextResponse.json(items)
}

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { productId, size, quantity = 1 } = await req.json()
  if (!productId || !size) return NextResponse.json({ error: 'productId and size required' }, { status: 400 })

  // Check stock
  const product = await db.select().from(products).where(eq(products.id, productId)).limit(1)
  if (product.length === 0) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
  const sizeOption = (product[0].sizes as { size: string; stock: number }[]).find(s => s.size === size)
  if (!sizeOption || sizeOption.stock < 1) return NextResponse.json({ error: 'Size out of stock' }, { status: 400 })

  // Upsert cart item
  const existing = await db.select().from(cartItems)
    .where(and(eq(cartItems.userId, session.user.id), eq(cartItems.productId, productId), eq(cartItems.size, size)))
    .limit(1)

  if (existing.length > 0) {
    await db.update(cartItems).set({ quantity: existing[0].quantity + quantity }).where(eq(cartItems.id, existing[0].id))
  } else {
    await db.insert(cartItems).values({ userId: session.user.id, productId, size, quantity })
  }

  return NextResponse.json({ success: true })
}
