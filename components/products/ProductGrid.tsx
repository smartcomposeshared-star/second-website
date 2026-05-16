import ProductCard from './ProductCard'

type Product = {
  id: string
  name: string
  slug: string
  price: string
  brand: string | null
  images: string[]
}

export default function ProductGrid({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return (
      <div className="col-span-full text-center py-20">
        <p className="text-6xl mb-4">👟</p>
        <p className="text-gray-500 text-lg">No kicks found. Try different filters.</p>
      </div>
    )
  }
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {products.map(p => <ProductCard key={p.id} product={p} />)}
    </div>
  )
}
