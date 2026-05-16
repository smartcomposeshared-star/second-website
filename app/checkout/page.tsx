'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import ShippingForm from '@/components/checkout/ShippingForm'
import OrderSummary from '@/components/checkout/OrderSummary'

type Step = 'summary' | 'address' | 'confirmed'

export default function CheckoutPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('summary')
  const [cartItems, setCartItems] = useState<any[]>([])
  const [address, setAddress] = useState({ name: '', address: '', city: '', phone: '' })
  const [orderId, setOrderId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/cart').then(r => {
      if (r.status === 401) { router.push('/login'); return null }
      return r.json()
    }).then(data => { if (data) setCartItems(data) })
  }, [])

  async function placeOrder() {
    setError('')
    setLoading(true)
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shippingAddress: address, cartSnapshot: cartItems }),
    })
    setLoading(false)
    if (res.ok) {
      const order = await res.json()
      setOrderId(order.id)
      setStep('confirmed')
    } else {
      const data = await res.json()
      setError(data.error ?? 'Failed to place order. Please try again.')
    }
  }

  if (step === 'confirmed') {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <p className="text-6xl mb-4">🎉</p>
        <h1 className="text-4xl font-black mb-4">Order Confirmed!</h1>
        <p className="text-gray-600 mb-2">Your kicks are on the way.</p>
        <p className="text-sm text-gray-400 mb-8">Order ID: #{orderId.slice(0, 8).toUpperCase()}</p>
        <p className="text-gray-600 mb-8">Payment: Cash on Delivery · Check your email for confirmation.</p>
        <button onClick={() => router.push('/account')} className="btn-primary">View My Orders</button>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-black mb-8">Checkout</h1>
      <div className="grid md:grid-cols-2 gap-12">
        <div>
          {step === 'summary' ? (
            <>
              <h2 className="text-xl font-black mb-4">Order Summary</h2>
              <OrderSummary items={cartItems} />
              <button onClick={() => setStep('address')} className="btn-primary w-full mt-6">Continue to Shipping</button>
            </>
          ) : (
            <>
              <h2 className="text-xl font-black mb-4">Shipping Details</h2>
              <ShippingForm value={address} onChange={setAddress} />
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm mt-6">
                  {error}
                </div>
              )}
              <button onClick={placeOrder} disabled={loading} className="btn-primary w-full mt-6">
                {loading ? 'Placing order...' : 'Place Order (Cash on Delivery)'}
              </button>
              <button onClick={() => setStep('summary')} className="w-full text-sm text-gray-500 hover:text-purple-600 mt-3">
                ← Back to summary
              </button>
            </>
          )}
        </div>
        <div className="bg-gray-50 rounded-2xl p-6 h-fit">
          <h3 className="font-black mb-4">Your Items</h3>
          <OrderSummary items={cartItems} />
        </div>
      </div>
    </div>
  )
}
