'use client'

import { useState, useEffect } from 'react'
import OrderTable from '@/components/admin/OrderTable'

export default function AdminOrdersPage() {
  const [orderList, setOrderList] = useState<any[]>([])

  async function loadOrders() {
    const res = await fetch('/api/orders')
    if (res.ok) setOrderList(await res.json())
  }

  async function handleStatusChange(id: string, status: string) {
    const res = await fetch(`/api/orders/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    if (res.ok) {
      setOrderList(prev => prev.map(o => o.id === id ? { ...o, status } : o))
    }
  }

  useEffect(() => { loadOrders() }, [])

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-black mb-8">Orders</h1>
      <div className="card p-6">
        {orderList.length === 0 ? (
          <p className="text-gray-400 text-center py-8">No orders yet.</p>
        ) : (
          <OrderTable orders={orderList} onStatusChange={handleStatusChange} />
        )}
      </div>
    </div>
  )
}
