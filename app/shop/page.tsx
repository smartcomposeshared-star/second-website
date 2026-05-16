import { db } from '@/lib/db'
import { products } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import ProductGrid from '@/components/products/ProductGrid'
import ProductFilters from '@/components/products/ProductFilters'
import { Suspense } from 'react'

export default async function ShopPage({
  searchParams,
}: {
  searchParams: { category?: string; brand?: string; search?: string }
}) {
  let query = db.select().from(products).$dynamic()
  if (searchParams.category) query = query.where(eq(products.category, searchParams.category))
  if (searchParams.brand) query = query.where(eq(products.brand, searchParams.brand))

  const allProducts = await query

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-black mb-2">Shop</h1>
      <p className="text-gray-500 mb-8">{allProducts.length} styles available</p>
      <div className="flex flex-col md:flex-row gap-8">
        <aside className="md:w-56 shrink-0">
          <Suspense>
            <ProductFilters />
          </Suspense>
        </aside>
        <div className="flex-1">
          <ProductGrid products={allProducts as any} />
        </div>
      </div>
    </div>
  )
}
