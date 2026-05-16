import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { orders, orderItems, cartItems, products } from '@/lib/db/schema'
import { eq, desc } from 'drizzle-orm'
import { getSession } from '@/lib/auth/session'
import { sendOrderConfirmationEmail } from '@/lib/email/resend'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let query = db.select().from(orders).$dynamic()
  if (session.user.role !== 'admin') query = query.where(eq(orders.userId, session.user.id))
  query = query.orderBy(desc(orders.createdAt))

  const result = await query
  return NextResponse.json(result)
}

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { shippingAddress } = await req.json()
  if (!shippingAddress?.name || !shippingAddress?.address || !shippingAddress?.city || !shippingAddress?.phone) {
    return NextResponse.json({ error: 'Complete shipping address required' }, { status: 400 })
  }

  // Fetch cart from DB — never trust client-side prices
  const dbCartItems = await db
    .select({
      id: cartItems.id,
      size: cartItems.size,
      quantity: cartItems.quantity,
      product: {
        id: products.id,
        name: products.name,
        price: products.price,
      },
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .where(eq(cartItems.userId, session.user.id))

  if (dbCartItems.length === 0) {
    return NextResponse.json({ error: 'Cart is empty' }, { status: 400 })
  }

  const total = dbCartItems.reduce((sum, i) => sum + Number(i.product.price) * i.quantity, 0)

  const [order] = await db.insert(orders).values({
    userId: session.user.id,
    status: 'pending',
    total: total.toFixed(2),
    shippingAddress,
  }).returning()

  await db.insert(orderItems).values(
    dbCartItems.map((i) => ({
      orderId: order.id,
      productId: i.product.id,
      size: i.size,
      quantity: i.quantity,
      priceAtPurchase: Number(i.product.price).toFixed(2),
    }))
  )

  await db.delete(cartItems).where(eq(cartItems.userId, session.user.id))
  await sendOrderConfirmationEmail(session.user.email, order.id, total.toFixed(2))

  return NextResponse.json(order, { status: 201 })
}
