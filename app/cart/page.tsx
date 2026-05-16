'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import CartItem from '@/components/cart/CartItem'
import CartSummary from '@/components/cart/CartSummary'
import Link from 'next/link'

export default function CartPage() {
  const router = useRouter()
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  async function loadCart() {
    const res = await fetch('/api/cart')
    if (res.ok) setItems(await res.json())
    setLoading(false)
  }

  async function removeItem(id: string) {
    const res = await fetch(`/api/cart/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setItems(prev => prev.filter(i => i.id !== id))
    } else if (res.status === 401) {
      router.push('/login')
    }
  }

  useEffect(() => { loadCart() }, [])

  const total = items.reduce((sum, i) => sum + Number(i.product.price) * i.quantity, 0)

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-20 text-center text-gray-400">Loading...</div>

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-6xl mb-4">🛒</p>
        <h2 className="text-2xl font-black mb-4">Your cart is empty</h2>
        <Link href="/shop" className="btn-primary inline-block">Start Shopping</Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-black mb-8">Your Cart</h1>
      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2">
          {items.map(item => <CartItem key={item.id} item={item} onRemove={removeItem} />)}
        </div>
        <div>
          <CartSummary total={total} itemCount={items.reduce((s, i) => s + i.quantity, 0)} />
        </div>
      </div>
    </div>
  )
}
