import Image from 'next/image'
import { formatPrice } from '@/lib/utils'
import { Trash2 } from 'lucide-react'

type CartItemProps = {
  item: {
    id: string
    size: string
    quantity: number
    product: { name: string; slug: string; price: string; images: unknown }
  }
  onRemove: (id: string) => void
}

export default function CartItem({ item, onRemove }: CartItemProps) {
  const images = Array.isArray(item.product.images) ? item.product.images as string[] : []
  return (
    <div className="flex gap-4 py-4 border-b border-gray-100">
      <div className="w-20 h-20 bg-gray-50 rounded-xl overflow-hidden relative shrink-0">
        {images[0] ? (
          <Image src={images[0]} alt={item.product.name} fill className="object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-3xl">👟</div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-gray-900 truncate">{item.product.name}</p>
        <p className="text-sm text-gray-500">Size: {item.size} · Qty: {item.quantity}</p>
        <p className="font-black text-purple-600">{formatPrice(Number(item.product.price) * item.quantity)}</p>
      </div>
      <button onClick={() => onRemove(item.id)} className="text-gray-400 hover:text-red-500 transition-colors self-start p-1">
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  )
}
