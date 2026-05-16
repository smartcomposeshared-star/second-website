import Link from 'next/link'
import { formatPrice } from '@/lib/utils'

export default function CartSummary({ total, itemCount }: { total: number; itemCount: number }) {
  return (
    <div className="bg-gray-50 rounded-2xl p-6 space-y-4">
      <h3 className="font-black text-lg">Order Summary</h3>
      <div className="flex justify-between text-gray-600">
        <span>Items ({itemCount})</span>
        <span>{formatPrice(total)}</span>
      </div>
      <div className="flex justify-between text-gray-600">
        <span>Delivery</span>
        <span className="text-green-600 font-semibold">Free</span>
      </div>
      <div className="border-t border-gray-200 pt-4 flex justify-between font-black text-lg">
        <span>Total</span>
        <span>{formatPrice(total)}</span>
      </div>
      <Link href="/checkout" className="btn-primary block text-center">
        Checkout
      </Link>
      <p className="text-center text-xs text-gray-400">Cash on Delivery · Free Returns</p>
    </div>
  )
}
