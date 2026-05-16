import Link from 'next/link'
import { ShoppingCart, User } from 'lucide-react'
import { getSession } from '@/lib/auth/session'

export default async function Navbar() {
  const session = await getSession()
  const userHref = session ? '/account' : '/login'

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-gray-100">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="text-2xl font-black bg-brand-gradient bg-clip-text text-transparent">
          VibeSoles
        </Link>
        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-gray-700">
          <Link href="/shop" className="hover:text-purple-600 transition-colors">Shop</Link>
          <Link href={userHref} className="hover:text-purple-600 transition-colors">Account</Link>
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/cart" className="relative p-2 hover:bg-gray-100 rounded-full transition-colors">
            <ShoppingCart className="w-5 h-5" />
          </Link>
          <Link href={userHref} className="hidden md:flex items-center gap-1 p-2 hover:bg-gray-100 rounded-full transition-colors">
            <User className="w-5 h-5" />
          </Link>
        </div>
      </div>
    </header>
  )
}
