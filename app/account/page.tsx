import { getSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { orders, orderItems, products } from '@/lib/db/schema'
import { eq, desc } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { formatPrice } from '@/lib/utils'
import LogoutButton from '@/components/account/LogoutButton'

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  shipped: 'bg-purple-100 text-purple-800',
  delivered: 'bg-green-100 text-green-800',
}

export default async function AccountPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  const userOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, session.user.id))
    .orderBy(desc(orders.createdAt))

  const ordersWithItems = await Promise.all(
    userOrders.map(async (order) => {
      const items = await db
        .select({ orderItem: orderItems, product: products })
        .from(orderItems)
        .innerJoin(products, eq(orderItems.productId, products.id))
        .where(eq(orderItems.orderId, order.id))
      return { ...order, items }
    })
  )

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="flex items-start justify-between mb-2">
        <h1 className="text-4xl font-black">My Account</h1>
        <LogoutButton />
      </div>
      <p className="text-gray-500 mb-8">{session.user.email}</p>

      <h2 className="text-2xl font-black mb-6">Order History</h2>

      {ordersWithItems.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-5xl mb-4">📦</p>
          <p className="text-gray-500">No orders yet. Time to cop some kicks!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {ordersWithItems.map(order => (
            <div key={order.id} className="card p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="font-black text-lg">#{order.id.slice(0, 8).toUpperCase()}</p>
                  <p className="text-sm text-gray-400">{new Date(order.createdAt!).toLocaleDateString()}</p>
                </div>
                <div className="text-right">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase ${STATUS_COLORS[order.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {order.status}
                  </span>
                  <p className="font-black mt-1">{formatPrice(order.total)}</p>
                </div>
              </div>
              <div className="space-y-1">
                {order.items.map(({ orderItem, product }) => (
                  <p key={orderItem.id} className="text-sm text-gray-600">
                    {product.name} · Size {orderItem.size} · Qty {orderItem.quantity}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
