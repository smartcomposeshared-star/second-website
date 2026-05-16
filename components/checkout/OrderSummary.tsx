import { formatPrice } from '@/lib/utils'

export default function OrderSummary({ items }: { items: any[] }) {
  const total = items.reduce((sum, i) => sum + Number(i.product.price) * i.quantity, 0)

  return (
    <div className="space-y-3">
      {items.map(item => (
        <div key={item.id} className="flex justify-between text-sm">
          <span className="text-gray-700">{item.product.name} × {item.quantity} <span className="text-gray-400">(Size {item.size})</span></span>
          <span className="font-semibold">{formatPrice(Number(item.product.price) * item.quantity)}</span>
        </div>
      ))}
      <div className="border-t border-gray-200 pt-3 flex justify-between font-black">
        <span>Total (Cash on Delivery)</span>
        <span>{formatPrice(total)}</span>
      </div>
    </div>
  )
}
