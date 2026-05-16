import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { products } from '@/lib/db/schema'
import { eq, ilike, or } from 'drizzle-orm'
import { getSession } from '@/lib/auth/session'
import { generateSlug } from '@/lib/utils'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const category = searchParams.get('category')
  const brand = searchParams.get('brand')
  const search = searchParams.get('search')
  const slug = searchParams.get('slug')

  let query = db.select().from(products).$dynamic()

  if (category) query = query.where(eq(products.category, category))
  if (brand) query = query.where(eq(products.brand, brand))
  if (search) query = query.where(
    or(ilike(products.name, `%${search}%`), ilike(products.brand, `%${search}%`))
  )
  if (slug) query = query.where(eq(products.slug, slug))

  const result = await query
  return NextResponse.json(result)
}

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await req.json()
  const { name, description, price, brand, category, sizes, images } = body

  if (!name || !price) {
    return NextResponse.json({ error: 'Name and price required' }, { status: 400 })
  }

  const slug = generateSlug(name)
  const result = await db.insert(products).values({
    name, slug, description, price, brand, category,
    sizes: sizes ?? [],
    images: images ?? [],
  }).returning()

  return NextResponse.json(result[0], { status: 201 })
}
