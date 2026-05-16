'use client'

import { useRouter, useSearchParams } from 'next/navigation'

const CATEGORIES = ['sneakers', 'high-tops', 'slides', 'boots']
const BRANDS = ['Nike', 'Adidas', 'Jordan', 'New Balance', 'VibeSoles']

export default function ProductFilters() {
  const router = useRouter()
  const searchParams = useSearchParams()

  function setFilter(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (params.get(key) === value) params.delete(key)
    else params.set(key, value)
    router.push(`/shop?${params.toString()}`)
  }

  const activeCategory = searchParams.get('category')
  const activeBrand = searchParams.get('brand')

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-bold text-sm uppercase tracking-wider text-gray-500 mb-3">Category</h3>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setFilter('category', cat)}
              className={`px-3 py-1 rounded-full text-sm font-semibold border transition-colors ${
                activeCategory === cat
                  ? 'bg-brand-gradient text-white border-transparent'
                  : 'border-gray-300 text-gray-600 hover:border-purple-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>
      <div>
        <h3 className="font-bold text-sm uppercase tracking-wider text-gray-500 mb-3">Brand</h3>
        <div className="flex flex-wrap gap-2">
          {BRANDS.map(brand => (
            <button
              key={brand}
              onClick={() => setFilter('brand', brand)}
              className={`px-3 py-1 rounded-full text-sm font-semibold border transition-colors ${
                activeBrand === brand
                  ? 'bg-brand-gradient text-white border-transparent'
                  : 'border-gray-300 text-gray-600 hover:border-purple-400'
              }`}
            >
              {brand}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
