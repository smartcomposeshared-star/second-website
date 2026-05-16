import { db } from '@/lib/db'
import { orders, products } from '@/lib/db/schema'
import { eq, count, sql } from 'drizzle-orm'
import { formatPrice } from '@/lib/utils'
import Link from 'next/link'

export default async function AdminDashboard() {
  const [totalOrders] = await db.select({ count: count() }).from(orders)
  const [pendingOrders] = await db.select({ count: count() }).from(orders).where(eq(orders.status, 'pending'))
  const [totalProducts] = await db.select({ count: count() }).from(products)
  const revenueResult = await db.select({ total: sql<string>`COALESCE(SUM(total), 0)` }).from(orders)
  const recentOrders = await db.select().from(orders).orderBy(sql`created_at DESC`).limit(5)

  const stats = [
    { label: 'Total Orders', value: totalOrders.count },
    { label: 'Pending', value: pendingOrders.count },
    { label: 'Products', value: totalProducts.count },
    { label: 'Revenue', value: formatPrice(revenueResult[0].total) },
  ]

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-black mb-2">Admin Dashboard</h1>
      <div className="flex gap-4 mb-8">
        <Link href="/admin/products" className="btn-outline text-sm py-2 px-4">Manage Products</Link>
        <Link href="/admin/orders" className="btn-outline text-sm py-2 px-4">Manage Orders</Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
        {stats.map(s => (
          <div key={s.label} className="card p-6 text-center">
            <p className="text-3xl font-black text-purple-600">{s.value}</p>
            <p className="text-sm text-gray-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>
      <h2 className="text-2xl font-black mb-4">Recent Orders</h2>
      <div className="card p-6">
        {recentOrders.length === 0 ? (
          <p className="text-gray-400 text-center py-8">No orders yet.</p>
        ) : (
          recentOrders.map(o => (
            <div key={o.id} className="flex justify-between py-2 border-b border-gray-100 last:border-0">
              <span className="font-mono text-xs font-bold">#{o.id.slice(0, 8).toUpperCase()}</span>
              <span className="text-gray-500 text-sm">{o.status}</span>
              <span className="font-bold">{formatPrice(o.total)}</span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
