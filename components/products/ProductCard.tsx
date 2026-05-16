import Link from 'next/link'
import Image from 'next/image'
import { formatPrice } from '@/lib/utils'

type Product = {
  id: string
  name: string
  slug: string
  price: string
  brand: string | null
  images: string[]
}

export default function ProductCard({ product }: { product: Product }) {
  const image = product.images[0] ?? null

  return (
    <Link href={`/shop/${product.slug}`} className="card block group overflow-hidden">
      <div className="aspect-square bg-gray-50 relative overflow-hidden">
        {image ? (
          <Image src={image} alt={product.name} fill className="object-cover group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-6xl">👟</div>
        )}
      </div>
      <div className="p-4">
        {product.brand && <p className="text-xs font-bold text-purple-600 uppercase tracking-wider mb-1">{product.brand}</p>}
        <h3 className="font-bold text-gray-900 mb-1 group-hover:text-purple-600 transition-colors">{product.name}</h3>
        <p className="text-lg font-black text-gray-900">{formatPrice(product.price)}</p>
      </div>
    </Link>
  )
}
