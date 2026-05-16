import Link from 'next/link'
import { Home, ShoppingBag, ShoppingCart, User } from 'lucide-react'

export default function MobileNav() {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-100 flex">
      {[
        { href: '/', icon: Home, label: 'Home' },
        { href: '/shop', icon: ShoppingBag, label: 'Shop' },
        { href: '/cart', icon: ShoppingCart, label: 'Cart' },
        { href: '/account', icon: User, label: 'Account' },
      ].map(({ href, icon: Icon, label }) => (
        <Link key={href} href={href} className="flex-1 flex flex-col items-center py-3 gap-1 text-gray-500 hover:text-purple-600 transition-colors">
          <Icon className="w-5 h-5" />
          <span className="text-xs font-medium">{label}</span>
        </Link>
      ))}
    </nav>
  )
}
