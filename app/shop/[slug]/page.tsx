'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import SizeSelector from '@/components/products/SizeSelector'
import ReviewSection from '@/components/reviews/ReviewSection'
import { formatPrice } from '@/lib/utils'

export default function ProductDetailPage() {
  const { slug } = useParams()
  const router = useRouter()
  const [product, setProduct] = useState<any>(null)
  const [selectedSize, setSelectedSize] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!slug) return
    fetch(`/api/products?slug=${encodeURIComponent(slug as string)}`)
      .then(r => r.json())
      .then(data => {
        const found = Array.isArray(data) && data.length > 0 ? data[0] : null
        if (!found) router.push('/shop')
        else setProduct(found)
      })
  }, [slug])

  async function addToCart() {
    if (!selectedSize) { setMessage('Please select a size'); return }
    setAdding(true)
    const res = await fetch('/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: product.id, size: selectedSize, quantity: 1 }),
    })
    setAdding(false)
    if (res.ok) setMessage('Added to cart!')
    else if (res.status === 401) router.push('/login')
    else setMessage('Something went wrong')
  }

  if (!product) return <div className="max-w-6xl mx-auto px-4 py-20 text-center text-gray-400">Loading...</div>

  const sizes = (product.sizes as { size: string; stock: number }[]) ?? []

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <div className="grid md:grid-cols-2 gap-12">
        <div className="aspect-square bg-gray-50 rounded-2xl overflow-hidden relative">
          {product.images?.[0] ? (
            <Image src={product.images[0]} alt={product.name} fill className="object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-9xl">👟</div>
          )}
        </div>
        <div className="flex flex-col gap-6">
          {product.brand && <p className="text-sm font-bold text-purple-600 uppercase tracking-wider">{product.brand}</p>}
          <h1 className="text-4xl font-black">{product.name}</h1>
          <p className="text-3xl font-black">{formatPrice(product.price)}</p>
          {product.description && <p className="text-gray-600">{product.description}</p>}
          {sizes.length > 0 && (
            <SizeSelector sizes={sizes} selected={selectedSize} onChange={setSelectedSize} />
          )}
          {message && (
            <p className={message.includes('Added') ? 'text-green-600 font-semibold' : 'text-red-600 font-semibold'}>
              {message}
            </p>
          )}
          <button onClick={addToCart} disabled={adding} className="btn-primary">
            {adding ? 'Adding...' : 'Add to Cart'}
          </button>
        </div>
      </div>
      <ReviewSection productId={product.id} />
    </div>
  )
}
