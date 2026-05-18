import * as dotenv from 'dotenv'
import { resolve } from 'path'
import { readFileSync } from 'fs'
import { v2 as cloudinary } from 'cloudinary'
import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import * as schema from '../lib/db/schema'

// Load env vars first — neon() reads DATABASE_URL below, so this must run before it
dotenv.config({ path: resolve(__dirname, '../.env.local') })

// Create DB connection after env vars are set
const sql = neon(process.env.DATABASE_URL!)
const db = drizzle(sql, { schema })
const { products: productsTable } = schema

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

function generateSlug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

async function uploadBuffer(buffer: Buffer, publicId: string): Promise<string> {
  return new Promise((res, rej) => {
    cloudinary.uploader.upload_stream(
      { folder: 'vibesoles', public_id: publicId, overwrite: false },
      (error, result) => {
        if (error || !result) rej(error ?? new Error('Upload failed'))
        else res(result.secure_url)
      }
    ).end(buffer)
  })
}

type SeedProduct = {
  name: string
  category: string
  brand: string
  price: string
  description: string
  sizes: { size: string; stock: number }[]
}

const SEED_PRODUCTS: SeedProduct[] = [
  {
    name: 'Air Boost 360', category: 'sneakers', brand: 'Nike', price: '129.99',
    description: 'Lightweight everyday runners with responsive cushioning.',
    sizes: [{ size: '40', stock: 5 }, { size: '42', stock: 8 }, { size: '44', stock: 3 }],
  },
  {
    name: 'Classic Low', category: 'sneakers', brand: 'Adidas', price: '89.99',
    description: 'Timeless clean profile for any outfit.',
    sizes: [{ size: '39', stock: 6 }, { size: '41', stock: 10 }, { size: '43', stock: 4 }],
  },
  {
    name: 'Sky High Pro', category: 'high-tops', brand: 'Jordan', price: '159.99',
    description: 'Ankle-hugging support with premium leather panels.',
    sizes: [{ size: '40', stock: 4 }, { size: '42', stock: 7 }, { size: '44', stock: 2 }],
  },
  {
    name: 'Street Riser', category: 'high-tops', brand: 'New Balance', price: '119.99',
    description: 'Urban-ready silhouette built for all-day comfort.',
    sizes: [{ size: '41', stock: 5 }, { size: '43', stock: 3 }, { size: '45', stock: 6 }],
  },
  {
    name: 'Pool Glide', category: 'slides', brand: 'Adidas', price: '39.99',
    description: 'Contoured footbed and quick-dry strap.',
    sizes: [{ size: '38', stock: 10 }, { size: '40', stock: 15 }, { size: '42', stock: 8 }],
  },
  {
    name: 'Vibe Slip', category: 'slides', brand: 'VibeSoles', price: '45.00',
    description: 'Our signature slide with memory foam insole.',
    sizes: [{ size: '39', stock: 7 }, { size: '41', stock: 12 }, { size: '43', stock: 5 }],
  },
  {
    name: 'Trail Crusher', category: 'boots', brand: 'Nike', price: '189.99',
    description: 'Waterproof upper and aggressive lug sole.',
    sizes: [{ size: '41', stock: 4 }, { size: '43', stock: 6 }, { size: '45', stock: 2 }],
  },
  {
    name: 'Urban Trek', category: 'boots', brand: 'VibeSoles', price: '149.99',
    description: 'Street-meets-outdoors with weatherproof build.',
    sizes: [{ size: '40', stock: 5 }, { size: '42', stock: 8 }, { size: '44', stock: 3 }],
  },
]

async function main() {
  console.log('Uploading placeholder shoe image to Cloudinary...')
  const imgBuffer = readFileSync(resolve(__dirname, '../../assets/shoes.png'))
  const imageUrl = await uploadBuffer(imgBuffer, 'placeholder-shoe')
  console.log(`Uploaded: ${imageUrl}\n`)

  console.log('Seeding products...')
  for (const p of SEED_PRODUCTS) {
    const slug = generateSlug(p.name)
    try {
      await db.insert(productsTable).values({
        name: p.name,
        slug,
        description: p.description,
        price: p.price,
        brand: p.brand,
        category: p.category,
        sizes: p.sizes,
        images: [imageUrl],
      }).onConflictDoNothing()
      console.log(`  ✓ ${p.name} (${p.category})`)
    } catch (err) {
      console.error(`  ✗ ${p.name}:`, err)
    }
  }

  console.log('\nDone! Visit http://localhost:3000/shop to see all categories.')
  process.exit(0)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
