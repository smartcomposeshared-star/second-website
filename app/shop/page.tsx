import ProductList from '@/components/products/ProductList'
import ProductFilters from '@/components/products/ProductFilters'
import { Suspense } from 'react'

export default function ShopPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-black mb-8">Shop</h1>
      <div className="flex flex-col md:flex-row gap-8">
        <aside className="md:w-56 shrink-0">
          <Suspense>
            <ProductFilters />
          </Suspense>
        </aside>
        <div className="flex-1">
          <Suspense>
            <ProductList />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
