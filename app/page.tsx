import Link from 'next/link'
import { db } from '@/lib/db'
import { products } from '@/lib/db/schema'
import ProductCard from '@/components/products/ProductCard'

export default async function HomePage() {
  const featured = await db.select().from(products).limit(4)

  return (
    <div>
      {/* Hero */}
      <section className="bg-brand-gradient text-white py-24 px-4 text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-yellow-300 mb-4">New Drop 🔥</p>
        <h1 className="text-6xl md:text-8xl font-black mb-6 leading-none">
          Kick<br />Different.
        </h1>
        <p className="text-xl text-white/80 mb-10 max-w-md mx-auto">
          The freshest sneakers and streetwear. Drop into the vibe.
        </p>
        <Link href="/shop" className="inline-block bg-yellow-400 text-gray-900 font-black text-lg px-10 py-4 rounded-full hover:bg-yellow-300 transition-colors">
          Shop Now
        </Link>
      </section>

      {/* Categories */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="text-3xl font-black mb-8">Shop by Category</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {['Sneakers', 'High-Tops', 'Slides', 'Boots'].map(cat => (
            <Link
              key={cat}
              href={`/shop?category=${cat.toLowerCase().replace(' ', '-')}`}
              className="card p-6 text-center font-bold hover:shadow-md transition-shadow"
            >
              <span className="text-4xl block mb-2">👟</span>
              {cat}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      {featured.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 pb-16">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-black">Featured Drops</h2>
            <Link href="/shop" className="text-purple-600 font-bold hover:underline">View all →</Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {featured.map(p => <ProductCard key={p.id} product={p as any} />)}
          </div>
        </section>
      )}
    </div>
  )
}
