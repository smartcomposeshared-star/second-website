# VibeSoles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build VibeSoles — a full-stack sneaker e-commerce shop with OTP auth, product catalog, cart, cash-on-delivery checkout, order history, and admin panel.

**Architecture:** Next.js 14 App Router with React Server Components for pages, Route Handlers for all API endpoints, and Drizzle ORM connecting to NeonDB (PostgreSQL). Auth is a custom OTP flow via Resend with DB-persisted sessions and an httpOnly cookie.

**Tech Stack:** Next.js 14, TypeScript, Tailwind CSS, Drizzle ORM, @neondatabase/serverless, Resend, Cloudinary, Render.com

---

## File Map

```
(all paths relative to the git root: second-website/)

app/
  layout.tsx                      Root layout — fonts, global nav, footer
  globals.css                     Tailwind directives + custom CSS vars
  page.tsx                        Homepage — hero, featured drops, categories
  shop/
    page.tsx                      Catalog — product grid + filters
    [slug]/page.tsx               Product detail — images, sizes, add-to-cart
  cart/page.tsx                   Cart — items, subtotal, checkout CTA
  checkout/page.tsx               Checkout — address form + order confirm
  login/page.tsx                  OTP login — email step + code step
  account/page.tsx                My account — order history (protected)
  admin/
    page.tsx                      Admin dashboard — stats + recent orders
    products/page.tsx             Product management — list, add, edit
    orders/page.tsx               Order management — list, status updates

  api/
    auth/
      send-otp/route.ts           POST: generate OTP, email via Resend
      verify-otp/route.ts         POST: verify OTP, create session, set cookie
      logout/route.ts             POST: delete session, clear cookie
    products/
      route.ts                    GET: list products; POST: create (admin)
      [id]/route.ts               PUT: update (admin); DELETE: delete (admin)
    cart/
      route.ts                    GET: user cart; POST: add item
      [id]/route.ts               DELETE: remove item
    orders/
      route.ts                    GET: user orders / all (admin); POST: create
      [id]/route.ts               PUT: update status (admin)

lib/
  db/
    index.ts                      Neon serverless client + Drizzle instance
    schema.ts                     All Drizzle table definitions
  auth/
    session.ts                    getSession(), createSession(), deleteSession()
    otp.ts                        generateOTP(), verifyOTP()
  email/
    resend.ts                     Resend client + sendOTPEmail() + sendOrderConfirmation()
  cloudinary/
    upload.ts                     uploadImage() helper
  utils.ts                        generateSlug(), formatPrice(), cn()

components/
  layout/
    Navbar.tsx                    Top nav — logo, links, cart icon, auth state
    MobileNav.tsx                 Bottom nav bar for mobile
    Footer.tsx                    Simple footer
  ui/
    Button.tsx                    Gradient + outline variants
    Input.tsx                     Styled text input
    Badge.tsx                     Status badge (pending/shipped/etc)
  products/
    ProductCard.tsx               Card with image, name, price, hover effect
    ProductGrid.tsx               Responsive grid of ProductCards
    ProductFilters.tsx            Size / brand / price / category filters
    SizeSelector.tsx              Size picker with stock-aware disabled state
  cart/
    CartItem.tsx                  Single cart row — image, name, size, qty, remove
    CartSummary.tsx               Subtotal + checkout button
  checkout/
    ShippingForm.tsx              Name / address / city / phone fields
    OrderSummary.tsx              Read-only order items + total
  admin/
    ProductForm.tsx               Add/edit product form with Cloudinary upload
    ProductTable.tsx              Admin product list with edit/delete
    OrderTable.tsx                Admin order list with status dropdown

middleware.ts                     Protect /account and /admin routes
drizzle.config.ts                 Drizzle Kit config pointing to NeonDB
tailwind.config.ts                VibeSoles color theme
next.config.ts                    Image domains (Cloudinary, res.cloudinary.com)
.env.local                        Local env vars (never committed)
```

---

## Task 1: Project Setup

**Files:**
- Create: `package.json` (via create-next-app)
- Create: `tailwind.config.ts`
- Create: `drizzle.config.ts`
- Create: `.env.local`
- Create: `.gitignore`

- [ ] **Step 1: Scaffold Next.js app**

Run from `second-website/` (the git root):

```bash
npx create-next-app@14 . --typescript --tailwind --eslint --app --src-dir no --import-alias "@/*"
```

When prompted, answer: Yes to TypeScript, Yes to ESLint, Yes to Tailwind, Yes to App Router, No to src/ dir, `@/*` for import alias.

- [ ] **Step 2: Install all dependencies**

```bash
npm install drizzle-orm @neondatabase/serverless dotenv
npm install resend
npm install cloudinary
npm install -D drizzle-kit
```

- [ ] **Step 3: Create `.env.local`**

```bash
cat > .env.local << 'EOF'
DATABASE_URL=your_neon_connection_string_here
RESEND_API_KEY=your_resend_api_key_here
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
SESSION_SECRET=change_this_to_a_random_32_char_string
NEXT_PUBLIC_URL=http://localhost:3000
EOF
```

- [ ] **Step 4: Create `drizzle.config.ts`**

```typescript
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './lib/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
})
```

- [ ] **Step 5: Add db:migrate script to `package.json`**

Open `package.json` and add to the `"scripts"` object:

```json
"db:generate": "drizzle-kit generate",
"db:migrate": "drizzle-kit migrate",
"db:studio": "drizzle-kit studio"
```

- [ ] **Step 6: Add `.superpowers/` to `.gitignore`**

```bash
echo ".superpowers/" >> .gitignore
echo ".env.local" >> .gitignore
```

- [ ] **Step 7: Verify dev server starts**

```bash
npm run dev
```

Expected: Server running at http://localhost:3000 with default Next.js page. Stop it with Ctrl+C.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: scaffold Next.js 14 project with all dependencies"
```

---

## Task 2: Tailwind Theme + Global Styles

**Files:**
- Modify: `tailwind.config.ts`
- Modify: `app/globals.css`

- [ ] **Step 1: Replace `tailwind.config.ts` with VibeSoles theme**

```typescript
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          purple: '#7c3aed',
          pink: '#db2777',
          yellow: '#fbbf24',
        },
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #7c3aed, #db2777)',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

export default config
```

- [ ] **Step 2: Replace `app/globals.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  body {
    @apply bg-white text-gray-900 font-sans;
  }
}

@layer components {
  .btn-primary {
    @apply bg-brand-gradient text-white font-bold py-3 px-6 rounded-full transition-opacity hover:opacity-90 disabled:opacity-50;
  }
  .btn-outline {
    @apply border-2 border-purple-600 text-purple-600 font-bold py-3 px-6 rounded-full hover:bg-purple-50 transition-colors;
  }
  .card {
    @apply bg-white rounded-2xl shadow-sm border border-gray-100 hover:border-purple-300 transition-colors;
  }
  .input {
    @apply w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent;
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add tailwind.config.ts app/globals.css
git commit -m "feat: add VibeSoles brand theme and global styles"
```

---

## Task 3: Database Schema + Migrations

**Files:**
- Create: `lib/db/index.ts`
- Create: `lib/db/schema.ts`

- [ ] **Step 1: Create `lib/db/index.ts`**

```typescript
import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import * as schema from './schema'

const sql = neon(process.env.DATABASE_URL!)
export const db = drizzle(sql, { schema })
```

- [ ] **Step 2: Create `lib/db/schema.ts`**

```typescript
import { pgTable, uuid, text, numeric, integer, boolean, timestamp, jsonb } from 'drizzle-orm/pg-core'

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').unique().notNull(),
  role: text('role').notNull().default('user'),
  createdAt: timestamp('created_at').defaultNow(),
})

export const otpCodes = pgTable('otp_codes', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull(),
  code: text('code').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  used: boolean('used').default(false),
})

export const sessions = pgTable('sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  token: text('token').unique().notNull(),
  expiresAt: timestamp('expires_at').notNull(),
})

export const products = pgTable('products', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  slug: text('slug').unique().notNull(),
  description: text('description'),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  brand: text('brand'),
  category: text('category'),
  sizes: jsonb('sizes').notNull().default([]),
  images: jsonb('images').notNull().default([]),
  createdAt: timestamp('created_at').defaultNow(),
})

export const cartItems = pgTable('cart_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  productId: uuid('product_id').references(() => products.id, { onDelete: 'cascade' }).notNull(),
  size: text('size').notNull(),
  quantity: integer('quantity').notNull().default(1),
  createdAt: timestamp('created_at').defaultNow(),
})

export const orders = pgTable('orders', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id).notNull(),
  status: text('status').notNull().default('pending'),
  total: numeric('total', { precision: 10, scale: 2 }).notNull(),
  shippingAddress: jsonb('shipping_address').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
})

export const orderItems = pgTable('order_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').references(() => orders.id, { onDelete: 'cascade' }).notNull(),
  productId: uuid('product_id').references(() => products.id).notNull(),
  size: text('size').notNull(),
  quantity: integer('quantity').notNull(),
  priceAtPurchase: numeric('price_at_purchase', { precision: 10, scale: 2 }).notNull(),
})
```

- [ ] **Step 3: Generate and run migrations**

Make sure `DATABASE_URL` is set in `.env.local` with your actual NeonDB connection string, then:

```bash
npm run db:generate
npm run db:migrate
```

Expected: Drizzle creates a `drizzle/` folder with SQL migration files, then applies them to NeonDB. You should see "migrations applied successfully".

- [ ] **Step 4: Commit**

```bash
git add lib/db/ drizzle/ drizzle.config.ts
git commit -m "feat: add Drizzle schema and run initial NeonDB migration"
```

---

## Task 4: Auth Utilities (Session + OTP)

**Files:**
- Create: `lib/auth/session.ts`
- Create: `lib/auth/otp.ts`
- Create: `lib/utils.ts`

- [ ] **Step 1: Create `lib/utils.ts`**

```typescript
import { type ClassValue, clsx } from 'clsx'

export function cn(...inputs: ClassValue[]) {
  return inputs.filter(Boolean).join(' ')
}

export function formatPrice(price: string | number): string {
  return `$${Number(price).toFixed(2)}`
}

export function generateSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}
```

Note: install clsx: `npm install clsx`

- [ ] **Step 2: Create `lib/auth/otp.ts`**

```typescript
import { db } from '@/lib/db'
import { otpCodes } from '@/lib/db/schema'
import { eq, and, gt } from 'drizzle-orm'
import crypto from 'crypto'

export function generateOTPCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function saveOTP(email: string, code: string): Promise<void> {
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
  await db.insert(otpCodes).values({ email, code, expiresAt, used: false })
}

export async function verifyOTP(email: string, code: string): Promise<boolean> {
  const now = new Date()
  const result = await db
    .select()
    .from(otpCodes)
    .where(
      and(
        eq(otpCodes.email, email),
        eq(otpCodes.code, code),
        eq(otpCodes.used, false),
        gt(otpCodes.expiresAt, now)
      )
    )
    .limit(1)

  if (result.length === 0) return false

  await db.update(otpCodes).set({ used: true }).where(eq(otpCodes.id, result[0].id))
  return true
}
```

- [ ] **Step 3: Create `lib/auth/session.ts`**

```typescript
import { db } from '@/lib/db'
import { sessions, users } from '@/lib/db/schema'
import { eq, and, gt } from 'drizzle-orm'
import { cookies } from 'next/headers'
import crypto from 'crypto'

const COOKIE_NAME = 'vibesoles_session'
const SESSION_DAYS = 30

export async function createSession(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)
  await db.insert(sessions).values({ userId, token, expiresAt })
  return token
}

export async function getSession() {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (!token) return null

  const now = new Date()
  const result = await db
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.token, token), gt(sessions.expiresAt, now)))
    .limit(1)

  return result[0] ?? null
}

export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (!token) return
  await db.delete(sessions).where(eq(sessions.token, token))
}

export function setSessionCookie(token: string): void {
  const cookieStore = cookies()
  // @ts-expect-error - cookies() returns ReadonlyRequestCookies in some contexts
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
    path: '/',
  })
}

export function clearSessionCookie(): void {
  const cookieStore = cookies()
  // @ts-expect-error
  cookieStore.set(COOKIE_NAME, '', { maxAge: 0, path: '/' })
}
```

- [ ] **Step 4: Commit**

```bash
git add lib/
git commit -m "feat: add OTP generation/verification and session management utilities"
```

---

## Task 5: Resend Email Utility

**Files:**
- Create: `lib/email/resend.ts`

- [ ] **Step 1: Create `lib/email/resend.ts`**

```typescript
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function sendOTPEmail(email: string, code: string): Promise<void> {
  await resend.emails.send({
    from: 'VibeSoles <noreply@vibesoles.com>',
    to: email,
    subject: `Your VibeSoles login code: ${code}`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px">
        <h1 style="background:linear-gradient(135deg,#7c3aed,#db2777);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-size:28px;margin-bottom:8px">VibeSoles</h1>
        <p style="color:#374151;font-size:16px">Your one-time login code is:</p>
        <div style="background:#f3f4f6;border-radius:12px;padding:24px;text-align:center;margin:24px 0">
          <span style="font-size:40px;font-weight:800;letter-spacing:8px;color:#7c3aed">${code}</span>
        </div>
        <p style="color:#6b7280;font-size:14px">This code expires in 10 minutes. Do not share it with anyone.</p>
      </div>
    `,
  })
}

export async function sendOrderConfirmationEmail(
  email: string,
  orderId: string,
  total: string
): Promise<void> {
  await resend.emails.send({
    from: 'VibeSoles <noreply@vibesoles.com>',
    to: email,
    subject: `Order confirmed — VibeSoles #${orderId.slice(0, 8)}`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px">
        <h1 style="background:linear-gradient(135deg,#7c3aed,#db2777);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-size:28px">VibeSoles</h1>
        <h2 style="color:#111827">Order Confirmed!</h2>
        <p style="color:#374151">Thanks for your order. We'll get your kicks shipped out soon.</p>
        <p style="color:#374151"><strong>Order ID:</strong> #${orderId.slice(0, 8).toUpperCase()}</p>
        <p style="color:#374151"><strong>Total:</strong> $${total}</p>
        <p style="color:#6b7280;font-size:14px">Payment: Cash on Delivery</p>
      </div>
    `,
  })
}
```

Note: Replace `noreply@vibesoles.com` with your verified Resend sender domain. During development, use your own email for testing.

- [ ] **Step 2: Commit**

```bash
git add lib/email/
git commit -m "feat: add Resend email utility for OTP and order confirmation"
```

---

## Task 6: Auth API Routes

**Files:**
- Create: `app/api/auth/send-otp/route.ts`
- Create: `app/api/auth/verify-otp/route.ts`
- Create: `app/api/auth/logout/route.ts`

- [ ] **Step 1: Create `app/api/auth/send-otp/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { otpCodes } from '@/lib/db/schema'
import { eq, and, gt, count } from 'drizzle-orm'
import { generateOTPCode, saveOTP } from '@/lib/auth/otp'
import { sendOTPEmail } from '@/lib/email/resend'

export async function POST(req: NextRequest) {
  const { email } = await req.json()

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Valid email required' }, { status: 400 })
  }

  // Rate limit: max 3 OTPs per email in 15 minutes
  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000)
  const recentCount = await db
    .select({ count: count() })
    .from(otpCodes)
    .where(and(eq(otpCodes.email, email), gt(otpCodes.expiresAt, fifteenMinutesAgo)))

  if (recentCount[0].count >= 3) {
    return NextResponse.json({ error: 'Too many attempts. Try again in 15 minutes.' }, { status: 429 })
  }

  const code = generateOTPCode()
  await saveOTP(email, code)
  await sendOTPEmail(email, code)

  return NextResponse.json({ success: true })
}
```

- [ ] **Step 2: Create `app/api/auth/verify-otp/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { verifyOTP } from '@/lib/auth/otp'
import { createSession } from '@/lib/auth/session'
import { cookies } from 'next/headers'

const COOKIE_NAME = 'vibesoles_session'
const SESSION_DAYS = 30

export async function POST(req: NextRequest) {
  const { email, code } = await req.json()

  if (!email || !code) {
    return NextResponse.json({ error: 'Email and code required' }, { status: 400 })
  }

  const valid = await verifyOTP(email, code)
  if (!valid) {
    return NextResponse.json({ error: 'Invalid or expired code' }, { status: 401 })
  }

  // Upsert user
  let user = await db.select().from(users).where(eq(users.email, email)).limit(1)
  if (user.length === 0) {
    const inserted = await db.insert(users).values({ email }).returning()
    user = inserted
  }

  const token = await createSession(user[0].id)

  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
    path: '/',
  })

  return NextResponse.json({ success: true, role: user[0].role })
}
```

- [ ] **Step 3: Create `app/api/auth/logout/route.ts`**

```typescript
import { NextResponse } from 'next/server'
import { deleteSession } from '@/lib/auth/session'
import { cookies } from 'next/headers'

export async function POST() {
  await deleteSession()
  const cookieStore = await cookies()
  cookieStore.set('vibesoles_session', '', { maxAge: 0, path: '/' })
  return NextResponse.json({ success: true })
}
```

- [ ] **Step 4: Manual test — send OTP**

With `npm run dev` running:

```bash
curl -X POST http://localhost:3000/api/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"email":"your@email.com"}'
```

Expected: `{"success":true}` and an email arrives with a 6-digit code.

- [ ] **Step 5: Commit**

```bash
git add app/api/auth/
git commit -m "feat: add OTP send/verify/logout API routes with rate limiting"
```

---

## Task 7: Middleware (Route Protection)

**Files:**
- Create: `middleware.ts`

- [ ] **Step 1: Create `middleware.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { neon } from '@neondatabase/serverless'

const COOKIE_NAME = 'vibesoles_session'

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  const token = req.cookies.get(COOKIE_NAME)?.value

  const isAccountRoute = pathname.startsWith('/account')
  const isAdminRoute = pathname.startsWith('/admin')

  if (!isAccountRoute && !isAdminRoute) return NextResponse.next()

  if (!token) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  // Verify session in DB
  const sql = neon(process.env.DATABASE_URL!)
  const result = await sql`
    SELECT s.id, u.role FROM sessions s
    JOIN users u ON s.user_id = u.id
    WHERE s.token = ${token} AND s.expires_at > NOW()
    LIMIT 1
  `

  if (result.length === 0) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  if (isAdminRoute && result[0].role !== 'admin') {
    return NextResponse.redirect(new URL('/', req.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/account/:path*', '/admin/:path*'],
}
```

- [ ] **Step 2: Commit**

```bash
git add middleware.ts
git commit -m "feat: add middleware to protect /account and /admin routes"
```

---

## Task 8: Layout, Navbar, and Footer

**Files:**
- Create: `components/layout/Navbar.tsx`
- Create: `components/layout/MobileNav.tsx`
- Create: `components/layout/Footer.tsx`
- Modify: `app/layout.tsx`

- [ ] **Step 1: Create `components/layout/Navbar.tsx`**

```tsx
import Link from 'next/link'
import { ShoppingCart, User } from 'lucide-react'

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-gray-100">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="text-2xl font-black bg-brand-gradient bg-clip-text text-transparent">
          VibeSoles
        </Link>
        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-gray-700">
          <Link href="/shop" className="hover:text-purple-600 transition-colors">Shop</Link>
          <Link href="/account" className="hover:text-purple-600 transition-colors">Account</Link>
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/cart" className="relative p-2 hover:bg-gray-100 rounded-full transition-colors">
            <ShoppingCart className="w-5 h-5" />
          </Link>
          <Link href="/login" className="hidden md:flex items-center gap-1 p-2 hover:bg-gray-100 rounded-full transition-colors">
            <User className="w-5 h-5" />
          </Link>
        </div>
      </div>
    </header>
  )
}
```

Note: install lucide-react: `npm install lucide-react`

- [ ] **Step 2: Create `components/layout/MobileNav.tsx`**

```tsx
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
```

- [ ] **Step 3: Create `components/layout/Footer.tsx`**

```tsx
export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-400 py-12 mt-20 pb-20 md:pb-12">
      <div className="max-w-6xl mx-auto px-4 text-center">
        <p className="text-2xl font-black bg-brand-gradient bg-clip-text text-transparent mb-2">VibeSoles</p>
        <p className="text-sm">© 2026 VibeSoles. All rights reserved.</p>
      </div>
    </footer>
  )
}
```

- [ ] **Step 4: Replace `app/layout.tsx`**

```tsx
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Navbar from '@/components/layout/Navbar'
import MobileNav from '@/components/layout/MobileNav'
import Footer from '@/components/layout/Footer'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'VibeSoles — Sneakers & Streetwear',
  description: 'The freshest kicks. Delivered.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Navbar />
        <main className="min-h-screen pb-16 md:pb-0">{children}</main>
        <Footer />
        <MobileNav />
      </body>
    </html>
  )
}
```

- [ ] **Step 5: Verify layout renders**

```bash
npm run dev
```

Open http://localhost:3000 — should show gradient "VibeSoles" nav, mobile bottom bar, and footer.

- [ ] **Step 6: Commit**

```bash
git add components/layout/ app/layout.tsx
git commit -m "feat: add Navbar, MobileNav, Footer and root layout"
```

---

## Task 9: Login Page (OTP UI)

**Files:**
- Create: `app/login/page.tsx`

- [ ] **Step 1: Create `app/login/page.tsx`**

```tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const router = useRouter()
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSendOTP(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const res = await fetch('/api/auth/send-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) { setError(data.error); return }
    setStep('code')
  }

  async function handleVerifyOTP(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const res = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code }),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) { setError(data.error); return }
    router.push(data.role === 'admin' ? '/admin' : '/account')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md">
        <h1 className="text-4xl font-black bg-brand-gradient bg-clip-text text-transparent mb-2">
          {step === 'email' ? 'Sign in' : 'Check your email'}
        </h1>
        <p className="text-gray-500 mb-8">
          {step === 'email'
            ? 'Enter your email to receive a login code.'
            : `We sent a 6-digit code to ${email}.`}
        </p>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 mb-4 text-sm">
            {error}
          </div>
        )}

        {step === 'email' ? (
          <form onSubmit={handleSendOTP} className="space-y-4">
            <input
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              className="input"
            />
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Sending...' : 'Send code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOTP} className="space-y-4">
            <input
              type="text"
              placeholder="000000"
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              maxLength={6}
              required
              className="input text-center text-3xl font-bold tracking-widest"
            />
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Verifying...' : 'Verify code'}
            </button>
            <button
              type="button"
              onClick={() => { setStep('email'); setCode(''); setError('') }}
              className="w-full text-sm text-gray-500 hover:text-purple-600"
            >
              Use a different email
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Test the login flow manually**

1. Go to http://localhost:3000/login
2. Enter your email, click "Send code" — check inbox for the OTP email
3. Enter the 6-digit code — you should be redirected to `/account`

- [ ] **Step 3: Commit**

```bash
git add app/login/
git commit -m "feat: add OTP login page with two-step email/code flow"
```

---

## Task 10: Products API

**Files:**
- Create: `app/api/products/route.ts`
- Create: `app/api/products/[id]/route.ts`

- [ ] **Step 1: Create `app/api/products/route.ts`**

```typescript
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

  let query = db.select().from(products).$dynamic()

  if (category) query = query.where(eq(products.category, category))
  if (brand) query = query.where(eq(products.brand, brand))
  if (search) query = query.where(
    or(ilike(products.name, `%${search}%`), ilike(products.brand, `%${search}%`))
  )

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
```

- [ ] **Step 2: Create `app/api/products/[id]/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { products } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { getSession } from '@/lib/auth/session'

async function requireAdmin() {
  const session = await getSession()
  if (!session || session.user.role !== 'admin') return null
  return session
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const result = await db.update(products).set(body).where(eq(products.id, params.id)).returning()
  if (result.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(result[0])
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  await db.delete(products).where(eq(products.id, params.id))
  return NextResponse.json({ success: true })
}
```

- [ ] **Step 3: Seed a test product via API**

With dev server running and your session cookie set (log in first via /login):

```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -b "vibesoles_session=YOUR_SESSION_TOKEN" \
  -d '{
    "name": "Air Vibe Pro",
    "description": "The freshest kicks in the game.",
    "price": "129.99",
    "brand": "VibeSoles",
    "category": "sneakers",
    "sizes": [{"size":"40","stock":5},{"size":"41","stock":3},{"size":"42","stock":8}],
    "images": []
  }'
```

Expected: 201 with the created product JSON.

- [ ] **Step 4: Commit**

```bash
git add app/api/products/
git commit -m "feat: add products API with admin-only create/update/delete"
```

---

## Task 11: Product Components + Shop Page

**Files:**
- Create: `components/products/ProductCard.tsx`
- Create: `components/products/ProductGrid.tsx`
- Create: `components/products/ProductFilters.tsx`
- Create: `app/shop/page.tsx`

- [ ] **Step 1: Create `components/products/ProductCard.tsx`**

```tsx
import Link from 'next/link'
import Image from 'next/image'
import { formatPrice } from '@/lib/utils'

type Product = {
  id: string
  name: string
  slug: string
  price: string
  brand: string | null
  images: string[]
}

export default function ProductCard({ product }: { product: Product }) {
  const image = product.images[0] ?? null

  return (
    <Link href={`/shop/${product.slug}`} className="card block group overflow-hidden">
      <div className="aspect-square bg-gray-50 relative overflow-hidden">
        {image ? (
          <Image src={image} alt={product.name} fill className="object-cover group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-6xl">👟</div>
        )}
      </div>
      <div className="p-4">
        {product.brand && <p className="text-xs font-bold text-purple-600 uppercase tracking-wider mb-1">{product.brand}</p>}
        <h3 className="font-bold text-gray-900 mb-1 group-hover:text-purple-600 transition-colors">{product.name}</h3>
        <p className="text-lg font-black text-gray-900">{formatPrice(product.price)}</p>
      </div>
    </Link>
  )
}
```

- [ ] **Step 2: Create `components/products/ProductGrid.tsx`**

```tsx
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
```

- [ ] **Step 3: Create `components/products/ProductFilters.tsx`**

```tsx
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
```

- [ ] **Step 4: Create `app/shop/page.tsx`**

```tsx
import { db } from '@/lib/db'
import { products } from '@/lib/db/schema'
import { eq, ilike } from 'drizzle-orm'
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
```

- [ ] **Step 5: Verify shop page**

Go to http://localhost:3000/shop — should show your seeded product. Click category/brand filters — URL updates and products filter.

- [ ] **Step 6: Commit**

```bash
git add components/products/ app/shop/page.tsx
git commit -m "feat: add product components and shop catalog page with filters"
```

---

## Task 12: Product Detail Page

**Files:**
- Create: `components/products/SizeSelector.tsx`
- Create: `app/shop/[slug]/page.tsx`

- [ ] **Step 1: Create `components/products/SizeSelector.tsx`**

```tsx
'use client'

type SizeOption = { size: string; stock: number }

export default function SizeSelector({
  sizes,
  selected,
  onChange,
}: {
  sizes: SizeOption[]
  selected: string | null
  onChange: (size: string) => void
}) {
  return (
    <div>
      <p className="font-bold text-sm uppercase tracking-wider text-gray-500 mb-3">Select Size</p>
      <div className="flex flex-wrap gap-2">
        {sizes.map(({ size, stock }) => (
          <button
            key={size}
            disabled={stock === 0}
            onClick={() => onChange(size)}
            className={`w-14 h-14 rounded-xl font-bold text-sm border-2 transition-all ${
              stock === 0
                ? 'border-gray-200 text-gray-300 cursor-not-allowed line-through'
                : selected === size
                ? 'border-purple-600 bg-purple-600 text-white'
                : 'border-gray-300 hover:border-purple-400'
            }`}
          >
            {size}
          </button>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create `app/shop/[slug]/page.tsx`**

```tsx
'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import SizeSelector from '@/components/products/SizeSelector'
import { formatPrice } from '@/lib/utils'
import { notFound } from 'next/navigation'

export default function ProductDetailPage() {
  const { slug } = useParams()
  const router = useRouter()
  const [product, setProduct] = useState<any>(null)
  const [selectedSize, setSelectedSize] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetch(`/api/products?slug=${slug}`)
      .then(r => r.json())
      .then(data => {
        const found = Array.isArray(data) ? data.find((p: any) => p.slug === slug) : null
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
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add components/products/SizeSelector.tsx app/shop/
git commit -m "feat: add product detail page with size selector and add-to-cart"
```

---

## Task 13: Homepage

**Files:**
- Modify: `app/page.tsx`

- [ ] **Step 1: Replace `app/page.tsx`**

```tsx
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
```

- [ ] **Step 2: Commit**

```bash
git add app/page.tsx
git commit -m "feat: add homepage with hero, categories, and featured products"
```

---

## Task 14: Cart API + Cart Page

**Files:**
- Create: `app/api/cart/route.ts`
- Create: `app/api/cart/[id]/route.ts`
- Create: `components/cart/CartItem.tsx`
- Create: `components/cart/CartSummary.tsx`
- Create: `app/cart/page.tsx`

- [ ] **Step 1: Create `app/api/cart/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { cartItems, products } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { getSession } from '@/lib/auth/session'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const items = await db
    .select({
      id: cartItems.id,
      size: cartItems.size,
      quantity: cartItems.quantity,
      product: {
        id: products.id,
        name: products.name,
        slug: products.slug,
        price: products.price,
        images: products.images,
        sizes: products.sizes,
      },
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .where(eq(cartItems.userId, session.user.id))

  return NextResponse.json(items)
}

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { productId, size, quantity = 1 } = await req.json()
  if (!productId || !size) return NextResponse.json({ error: 'productId and size required' }, { status: 400 })

  // Check stock
  const product = await db.select().from(products).where(eq(products.id, productId)).limit(1)
  if (product.length === 0) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
  const sizeOption = (product[0].sizes as { size: string; stock: number }[]).find(s => s.size === size)
  if (!sizeOption || sizeOption.stock < 1) return NextResponse.json({ error: 'Size out of stock' }, { status: 400 })

  // Upsert cart item
  const existing = await db.select().from(cartItems)
    .where(and(eq(cartItems.userId, session.user.id), eq(cartItems.productId, productId), eq(cartItems.size, size)))
    .limit(1)

  if (existing.length > 0) {
    await db.update(cartItems).set({ quantity: existing[0].quantity + quantity }).where(eq(cartItems.id, existing[0].id))
  } else {
    await db.insert(cartItems).values({ userId: session.user.id, productId, size, quantity })
  }

  return NextResponse.json({ success: true })
}
```

- [ ] **Step 2: Create `app/api/cart/[id]/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { cartItems } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { getSession } from '@/lib/auth/session'

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await db.delete(cartItems).where(and(eq(cartItems.id, params.id), eq(cartItems.userId, session.user.id)))
  return NextResponse.json({ success: true })
}
```

- [ ] **Step 3: Create `components/cart/CartItem.tsx`**

```tsx
import Image from 'next/image'
import { formatPrice } from '@/lib/utils'
import { Trash2 } from 'lucide-react'

type CartItemProps = {
  item: {
    id: string
    size: string
    quantity: number
    product: { name: string; slug: string; price: string; images: string[] }
  }
  onRemove: (id: string) => void
}

export default function CartItem({ item, onRemove }: CartItemProps) {
  return (
    <div className="flex gap-4 py-4 border-b border-gray-100">
      <div className="w-20 h-20 bg-gray-50 rounded-xl overflow-hidden relative shrink-0">
        {item.product.images[0] ? (
          <Image src={item.product.images[0]} alt={item.product.name} fill className="object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-3xl">👟</div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-gray-900 truncate">{item.product.name}</p>
        <p className="text-sm text-gray-500">Size: {item.size} · Qty: {item.quantity}</p>
        <p className="font-black text-purple-600">{formatPrice(Number(item.product.price) * item.quantity)}</p>
      </div>
      <button onClick={() => onRemove(item.id)} className="text-gray-400 hover:text-red-500 transition-colors self-start p-1">
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  )
}
```

- [ ] **Step 4: Create `components/cart/CartSummary.tsx`**

```tsx
import Link from 'next/link'
import { formatPrice } from '@/lib/utils'

export default function CartSummary({ total, itemCount }: { total: number; itemCount: number }) {
  return (
    <div className="bg-gray-50 rounded-2xl p-6 space-y-4">
      <h3 className="font-black text-lg">Order Summary</h3>
      <div className="flex justify-between text-gray-600">
        <span>Items ({itemCount})</span>
        <span>{formatPrice(total)}</span>
      </div>
      <div className="flex justify-between text-gray-600">
        <span>Delivery</span>
        <span className="text-green-600 font-semibold">Free</span>
      </div>
      <div className="border-t border-gray-200 pt-4 flex justify-between font-black text-lg">
        <span>Total</span>
        <span>{formatPrice(total)}</span>
      </div>
      <Link href="/checkout" className="btn-primary block text-center">
        Checkout
      </Link>
      <p className="text-center text-xs text-gray-400">Cash on Delivery · Free Returns</p>
    </div>
  )
}
```

- [ ] **Step 5: Create `app/cart/page.tsx`**

```tsx
'use client'

import { useEffect, useState } from 'react'
import CartItem from '@/components/cart/CartItem'
import CartSummary from '@/components/cart/CartSummary'
import Link from 'next/link'

export default function CartPage() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  async function loadCart() {
    const res = await fetch('/api/cart')
    if (res.ok) setItems(await res.json())
    setLoading(false)
  }

  async function removeItem(id: string) {
    await fetch(`/api/cart/${id}`, { method: 'DELETE' })
    setItems(prev => prev.filter(i => i.id !== id))
  }

  useEffect(() => { loadCart() }, [])

  const total = items.reduce((sum, i) => sum + Number(i.product.price) * i.quantity, 0)

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-20 text-center text-gray-400">Loading...</div>

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-6xl mb-4">🛒</p>
        <h2 className="text-2xl font-black mb-4">Your cart is empty</h2>
        <Link href="/shop" className="btn-primary inline-block">Start Shopping</Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-black mb-8">Your Cart</h1>
      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2">
          {items.map(item => <CartItem key={item.id} item={item} onRemove={removeItem} />)}
        </div>
        <div>
          <CartSummary total={total} itemCount={items.reduce((s, i) => s + i.quantity, 0)} />
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 6: Commit**

```bash
git add app/api/cart/ components/cart/ app/cart/
git commit -m "feat: add cart API, cart components, and cart page"
```

---

## Task 15: Orders API + Checkout Page

**Files:**
- Create: `app/api/orders/route.ts`
- Create: `app/api/orders/[id]/route.ts`
- Create: `components/checkout/ShippingForm.tsx`
- Create: `components/checkout/OrderSummary.tsx`
- Create: `app/checkout/page.tsx`

- [ ] **Step 1: Create `app/api/orders/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { orders, orderItems, cartItems } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { getSession } from '@/lib/auth/session'
import { sendOrderConfirmationEmail } from '@/lib/email/resend'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let query = db.select().from(orders).$dynamic()
  if (session.user.role !== 'admin') query = query.where(eq(orders.userId, session.user.id))

  const result = await query
  return NextResponse.json(result)
}

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { shippingAddress, cartSnapshot } = await req.json()
  if (!shippingAddress?.name || !shippingAddress?.address || !shippingAddress?.city || !shippingAddress?.phone) {
    return NextResponse.json({ error: 'Complete shipping address required' }, { status: 400 })
  }
  if (!Array.isArray(cartSnapshot) || cartSnapshot.length === 0) {
    return NextResponse.json({ error: 'Cart is empty' }, { status: 400 })
  }

  const total = cartSnapshot.reduce((sum: number, i: any) => sum + Number(i.product.price) * i.quantity, 0)

  const [order] = await db.insert(orders).values({
    userId: session.user.id,
    status: 'pending',
    total: total.toFixed(2),
    shippingAddress,
  }).returning()

  await db.insert(orderItems).values(
    cartSnapshot.map((i: any) => ({
      orderId: order.id,
      productId: i.product.id,
      size: i.size,
      quantity: i.quantity,
      priceAtPurchase: Number(i.product.price).toFixed(2),
    }))
  )

  // Clear cart
  await db.delete(cartItems).where(eq(cartItems.userId, session.user.id))

  // Send confirmation email
  await sendOrderConfirmationEmail(session.user.email, order.id, total.toFixed(2))

  return NextResponse.json(order, { status: 201 })
}
```

- [ ] **Step 2: Create `app/api/orders/[id]/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { orders } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { getSession } from '@/lib/auth/session'

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session || session.user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { status } = await req.json()
  const valid = ['pending', 'confirmed', 'shipped', 'delivered']
  if (!valid.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })

  const result = await db.update(orders).set({ status }).where(eq(orders.id, params.id)).returning()
  return NextResponse.json(result[0])
}
```

- [ ] **Step 3: Create `components/checkout/ShippingForm.tsx`**

```tsx
type ShippingAddress = { name: string; address: string; city: string; phone: string }

export default function ShippingForm({
  value,
  onChange,
}: {
  value: ShippingAddress
  onChange: (v: ShippingAddress) => void
}) {
  const field = (key: keyof ShippingAddress, label: string, placeholder: string) => (
    <div key={key}>
      <label className="block text-sm font-semibold text-gray-700 mb-1">{label}</label>
      <input
        className="input"
        placeholder={placeholder}
        value={value[key]}
        onChange={e => onChange({ ...value, [key]: e.target.value })}
        required
      />
    </div>
  )

  return (
    <div className="space-y-4">
      {field('name', 'Full Name', 'John Doe')}
      {field('address', 'Street Address', '123 Main St, Apt 4B')}
      {field('city', 'City', 'New York')}
      {field('phone', 'Phone Number', '+1 555 000 0000')}
    </div>
  )
}
```

- [ ] **Step 4: Create `components/checkout/OrderSummary.tsx`**

```tsx
import { formatPrice } from '@/lib/utils'

export default function OrderSummary({ items }: { items: any[] }) {
  const total = items.reduce((sum, i) => sum + Number(i.product.price) * i.quantity, 0)

  return (
    <div className="space-y-3">
      {items.map(item => (
        <div key={item.id} className="flex justify-between text-sm">
          <span className="text-gray-700">{item.product.name} × {item.quantity} <span className="text-gray-400">(Size {item.size})</span></span>
          <span className="font-semibold">{formatPrice(Number(item.product.price) * item.quantity)}</span>
        </div>
      ))}
      <div className="border-t border-gray-200 pt-3 flex justify-between font-black">
        <span>Total (Cash on Delivery)</span>
        <span>{formatPrice(total)}</span>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Create `app/checkout/page.tsx`**

```tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import ShippingForm from '@/components/checkout/ShippingForm'
import OrderSummary from '@/components/checkout/OrderSummary'

type Step = 'summary' | 'address' | 'confirmed'

export default function CheckoutPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('summary')
  const [cartItems, setCartItems] = useState<any[]>([])
  const [address, setAddress] = useState({ name: '', address: '', city: '', phone: '' })
  const [orderId, setOrderId] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch('/api/cart').then(r => {
      if (r.status === 401) { router.push('/login'); return }
      return r.json()
    }).then(data => { if (data) setCartItems(data) })
  }, [])

  async function placeOrder() {
    setLoading(true)
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shippingAddress: address, cartSnapshot: cartItems }),
    })
    setLoading(false)
    if (res.ok) {
      const order = await res.json()
      setOrderId(order.id)
      setStep('confirmed')
    }
  }

  if (step === 'confirmed') {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <p className="text-6xl mb-4">🎉</p>
        <h1 className="text-4xl font-black mb-4">Order Confirmed!</h1>
        <p className="text-gray-600 mb-2">Your kicks are on the way.</p>
        <p className="text-sm text-gray-400 mb-8">Order ID: #{orderId.slice(0, 8).toUpperCase()}</p>
        <p className="text-gray-600 mb-8">Payment: Cash on Delivery · Check your email for confirmation.</p>
        <button onClick={() => router.push('/account')} className="btn-primary">View My Orders</button>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-black mb-8">Checkout</h1>
      <div className="grid md:grid-cols-2 gap-12">
        <div>
          {step === 'summary' ? (
            <>
              <h2 className="text-xl font-black mb-4">Order Summary</h2>
              <OrderSummary items={cartItems} />
              <button onClick={() => setStep('address')} className="btn-primary w-full mt-6">Continue to Shipping</button>
            </>
          ) : (
            <>
              <h2 className="text-xl font-black mb-4">Shipping Details</h2>
              <ShippingForm value={address} onChange={setAddress} />
              <button onClick={placeOrder} disabled={loading} className="btn-primary w-full mt-6">
                {loading ? 'Placing order...' : 'Place Order (Cash on Delivery)'}
              </button>
              <button onClick={() => setStep('summary')} className="w-full text-sm text-gray-500 hover:text-purple-600 mt-3">
                ← Back to summary
              </button>
            </>
          )}
        </div>
        <div className="bg-gray-50 rounded-2xl p-6 h-fit">
          <h3 className="font-black mb-4">Your Items</h3>
          <OrderSummary items={cartItems} />
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 6: Commit**

```bash
git add app/api/orders/ components/checkout/ app/checkout/
git commit -m "feat: add orders API, checkout page, and order confirmation email"
```

---

## Task 16: Account Page (Order History)

**Files:**
- Create: `app/account/page.tsx`

- [ ] **Step 1: Create `app/account/page.tsx`**

```tsx
import { getSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { orders, orderItems, products } from '@/lib/db/schema'
import { eq, desc } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { formatPrice } from '@/lib/utils'

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  shipped: 'bg-purple-100 text-purple-800',
  delivered: 'bg-green-100 text-green-800',
}

export default async function AccountPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  const userOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, session.user.id))
    .orderBy(desc(orders.createdAt))

  const ordersWithItems = await Promise.all(
    userOrders.map(async (order) => {
      const items = await db
        .select({ orderItem: orderItems, product: products })
        .from(orderItems)
        .innerJoin(products, eq(orderItems.productId, products.id))
        .where(eq(orderItems.orderId, order.id))
      return { ...order, items }
    })
  )

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-black mb-2">My Account</h1>
      <p className="text-gray-500 mb-8">{session.user.email}</p>

      <h2 className="text-2xl font-black mb-6">Order History</h2>

      {ordersWithItems.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-5xl mb-4">📦</p>
          <p className="text-gray-500">No orders yet. Time to cop some kicks!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {ordersWithItems.map(order => (
            <div key={order.id} className="card p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="font-black text-lg">#{order.id.slice(0, 8).toUpperCase()}</p>
                  <p className="text-sm text-gray-400">{new Date(order.createdAt!).toLocaleDateString()}</p>
                </div>
                <div className="text-right">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase ${STATUS_COLORS[order.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {order.status}
                  </span>
                  <p className="font-black mt-1">{formatPrice(order.total)}</p>
                </div>
              </div>
              <div className="space-y-1">
                {order.items.map(({ orderItem, product }) => (
                  <p key={orderItem.id} className="text-sm text-gray-600">
                    {product.name} · Size {orderItem.size} · Qty {orderItem.quantity}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add app/account/
git commit -m "feat: add account page with order history"
```

---

## Task 17: Cloudinary Image Upload

**Files:**
- Create: `lib/cloudinary/upload.ts`
- Create: `app/api/upload/route.ts`

- [ ] **Step 1: Create `lib/cloudinary/upload.ts`**

```typescript
import { v2 as cloudinary } from 'cloudinary'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

export async function uploadImage(file: Buffer, filename: string): Promise<string> {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(
      { folder: 'vibesoles', public_id: filename, overwrite: true },
      (error, result) => {
        if (error || !result) reject(error)
        else resolve(result.secure_url)
      }
    ).end(file)
  })
}
```

- [ ] **Step 2: Create `app/api/upload/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { uploadImage } from '@/lib/cloudinary/upload'
import { getSession } from '@/lib/auth/session'

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const formData = await req.formData()
  const file = formData.get('file') as File
  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

  const buffer = Buffer.from(await file.arrayBuffer())
  const url = await uploadImage(buffer, `product-${Date.now()}`)

  return NextResponse.json({ url })
}
```

- [ ] **Step 3: Add Cloudinary domain to `next.config.ts`**

```typescript
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
  },
}

export default nextConfig
```

- [ ] **Step 4: Commit**

```bash
git add lib/cloudinary/ app/api/upload/ next.config.ts
git commit -m "feat: add Cloudinary image upload for product images"
```

---

## Task 18: Admin Panel

**Files:**
- Create: `components/admin/ProductForm.tsx`
- Create: `components/admin/ProductTable.tsx`
- Create: `components/admin/OrderTable.tsx`
- Create: `app/admin/page.tsx`
- Create: `app/admin/products/page.tsx`
- Create: `app/admin/orders/page.tsx`

- [ ] **Step 1: Create `components/admin/ProductForm.tsx`**

```tsx
'use client'

import { useState } from 'react'

type SizeEntry = { size: string; stock: number }

export default function ProductForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: any
  onSave: (data: any, imageFile?: File) => Promise<void>
  onCancel: () => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [price, setPrice] = useState(initial?.price ?? '')
  const [brand, setBrand] = useState(initial?.brand ?? '')
  const [category, setCategory] = useState(initial?.category ?? '')
  const [sizes, setSizes] = useState<SizeEntry[]>(initial?.sizes ?? [{ size: '', stock: 0 }])
  const [imageFile, setImageFile] = useState<File | undefined>()
  const [saving, setSaving] = useState(false)

  function updateSize(i: number, field: keyof SizeEntry, value: string | number) {
    setSizes(prev => prev.map((s, idx) => idx === i ? { ...s, [field]: value } : s))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    await onSave({ name, description, price, brand, category, sizes: sizes.filter(s => s.size) }, imageFile)
    setSaving(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-white rounded-2xl border border-gray-200 p-6">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold mb-1">Name *</label>
          <input className="input" value={name} onChange={e => setName(e.target.value)} required />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">Price *</label>
          <input className="input" type="number" step="0.01" value={price} onChange={e => setPrice(e.target.value)} required />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">Brand</label>
          <input className="input" value={brand} onChange={e => setBrand(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">Category</label>
          <select className="input" value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">Select...</option>
            {['sneakers', 'high-tops', 'slides', 'boots'].map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="block text-sm font-semibold mb-1">Description</label>
        <textarea className="input" rows={3} value={description} onChange={e => setDescription(e.target.value)} />
      </div>
      <div>
        <label className="block text-sm font-semibold mb-2">Sizes & Stock</label>
        {sizes.map((s, i) => (
          <div key={i} className="flex gap-2 mb-2">
            <input className="input" placeholder="Size (e.g. 42)" value={s.size} onChange={e => updateSize(i, 'size', e.target.value)} />
            <input className="input" type="number" placeholder="Stock" value={s.stock} onChange={e => updateSize(i, 'stock', Number(e.target.value))} />
            <button type="button" onClick={() => setSizes(prev => prev.filter((_, idx) => idx !== i))} className="text-red-400 px-2">✕</button>
          </div>
        ))}
        <button type="button" onClick={() => setSizes(prev => [...prev, { size: '', stock: 0 }])} className="text-purple-600 text-sm font-semibold">+ Add size</button>
      </div>
      <div>
        <label className="block text-sm font-semibold mb-1">Product Image</label>
        <input type="file" accept="image/*" onChange={e => setImageFile(e.target.files?.[0])} className="text-sm" />
      </div>
      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Product'}</button>
        <button type="button" onClick={onCancel} className="btn-outline">Cancel</button>
      </div>
    </form>
  )
}
```

- [ ] **Step 2: Create `components/admin/ProductTable.tsx`**

```tsx
import { formatPrice } from '@/lib/utils'

export default function ProductTable({
  products,
  onEdit,
  onDelete,
}: {
  products: any[]
  onEdit: (p: any) => void
  onDelete: (id: string) => void
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 text-left">
            <th className="pb-3 font-bold text-gray-500 uppercase tracking-wider text-xs">Product</th>
            <th className="pb-3 font-bold text-gray-500 uppercase tracking-wider text-xs">Brand</th>
            <th className="pb-3 font-bold text-gray-500 uppercase tracking-wider text-xs">Price</th>
            <th className="pb-3 font-bold text-gray-500 uppercase tracking-wider text-xs">Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map(p => (
            <tr key={p.id} className="border-b border-gray-100 hover:bg-gray-50">
              <td className="py-3 font-semibold">{p.name}</td>
              <td className="py-3 text-gray-500">{p.brand ?? '—'}</td>
              <td className="py-3 font-bold">{formatPrice(p.price)}</td>
              <td className="py-3 flex gap-2">
                <button onClick={() => onEdit(p)} className="text-purple-600 font-semibold hover:underline text-xs">Edit</button>
                <button onClick={() => onDelete(p.id)} className="text-red-500 font-semibold hover:underline text-xs">Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
```

- [ ] **Step 3: Create `components/admin/OrderTable.tsx`**

```tsx
import { formatPrice } from '@/lib/utils'

const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered']

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  shipped: 'bg-purple-100 text-purple-800',
  delivered: 'bg-green-100 text-green-800',
}

export default function OrderTable({
  orders,
  onStatusChange,
}: {
  orders: any[]
  onStatusChange: (id: string, status: string) => void
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 text-left">
            <th className="pb-3 font-bold text-gray-500 uppercase tracking-wider text-xs">Order</th>
            <th className="pb-3 font-bold text-gray-500 uppercase tracking-wider text-xs">Date</th>
            <th className="pb-3 font-bold text-gray-500 uppercase tracking-wider text-xs">Total</th>
            <th className="pb-3 font-bold text-gray-500 uppercase tracking-wider text-xs">Status</th>
          </tr>
        </thead>
        <tbody>
          {orders.map(order => (
            <tr key={order.id} className="border-b border-gray-100 hover:bg-gray-50">
              <td className="py-3 font-mono font-bold text-xs">#{order.id.slice(0, 8).toUpperCase()}</td>
              <td className="py-3 text-gray-500">{new Date(order.createdAt).toLocaleDateString()}</td>
              <td className="py-3 font-bold">{formatPrice(order.total)}</td>
              <td className="py-3">
                <select
                  value={order.status}
                  onChange={e => onStatusChange(order.id, e.target.value)}
                  className={`rounded-full px-2 py-1 text-xs font-bold border-0 ${STATUS_COLORS[order.status] ?? 'bg-gray-100'}`}
                >
                  {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
```

- [ ] **Step 4: Create `app/admin/page.tsx`**

```tsx
import { db } from '@/lib/db'
import { orders, products } from '@/lib/db/schema'
import { eq, count, sql } from 'drizzle-orm'
import { formatPrice } from '@/lib/utils'

export default async function AdminDashboard() {
  const [totalOrders] = await db.select({ count: count() }).from(orders)
  const [pendingOrders] = await db.select({ count: count() }).from(orders).where(eq(orders.status, 'pending'))
  const [totalProducts] = await db.select({ count: count() }).from(products)
  const revenueResult = await db.select({ total: sql<string>`COALESCE(SUM(total), 0)` }).from(orders)
  const recentOrders = await db.select().from(orders).orderBy(sql`created_at DESC`).limit(5)

  const stats = [
    { label: 'Total Orders', value: totalOrders.count },
    { label: 'Pending', value: pendingOrders.count },
    { label: 'Products', value: totalProducts.count },
    { label: 'Revenue', value: formatPrice(revenueResult[0].total) },
  ]

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-black mb-8">Admin Dashboard</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
        {stats.map(s => (
          <div key={s.label} className="card p-6 text-center">
            <p className="text-3xl font-black text-purple-600">{s.value}</p>
            <p className="text-sm text-gray-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>
      <h2 className="text-2xl font-black mb-4">Recent Orders</h2>
      <div className="card p-6">
        {recentOrders.map(o => (
          <div key={o.id} className="flex justify-between py-2 border-b border-gray-100 last:border-0">
            <span className="font-mono text-xs font-bold">#{o.id.slice(0, 8).toUpperCase()}</span>
            <span className="text-gray-500 text-sm">{o.status}</span>
            <span className="font-bold">{formatPrice(o.total)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Create `app/admin/products/page.tsx`**

```tsx
'use client'

import { useState, useEffect } from 'react'
import ProductForm from '@/components/admin/ProductForm'
import ProductTable from '@/components/admin/ProductTable'

export default function AdminProductsPage() {
  const [products, setProducts] = useState<any[]>([])
  const [editing, setEditing] = useState<any | null>(null)
  const [adding, setAdding] = useState(false)

  async function loadProducts() {
    const res = await fetch('/api/products')
    setProducts(await res.json())
  }

  useEffect(() => { loadProducts() }, [])

  async function handleSave(data: any, imageFile?: File) {
    let images = editing?.images ?? []

    if (imageFile) {
      const fd = new FormData()
      fd.append('file', imageFile)
      const uploadRes = await fetch('/api/upload', { method: 'POST', body: fd })
      const { url } = await uploadRes.json()
      images = [url, ...images]
    }

    const payload = { ...data, images }

    if (editing) {
      await fetch(`/api/products/${editing.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    } else {
      await fetch('/api/products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    }

    setEditing(null)
    setAdding(false)
    loadProducts()
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this product?')) return
    await fetch(`/api/products/${id}`, { method: 'DELETE' })
    loadProducts()
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl font-black">Products</h1>
        <button onClick={() => { setAdding(true); setEditing(null) }} className="btn-primary">+ Add Product</button>
      </div>

      {(adding || editing) && (
        <div className="mb-8">
          <h2 className="text-xl font-black mb-4">{editing ? 'Edit Product' : 'New Product'}</h2>
          <ProductForm initial={editing} onSave={handleSave} onCancel={() => { setAdding(false); setEditing(null) }} />
        </div>
      )}

      <div className="card p-6">
        <ProductTable products={products} onEdit={p => { setEditing(p); setAdding(false) }} onDelete={handleDelete} />
      </div>
    </div>
  )
}
```

- [ ] **Step 6: Create `app/admin/orders/page.tsx`**

```tsx
'use client'

import { useState, useEffect } from 'react'
import OrderTable from '@/components/admin/OrderTable'

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<any[]>([])

  async function loadOrders() {
    const res = await fetch('/api/orders')
    setOrders(await res.json())
  }

  async function handleStatusChange(id: string, status: string) {
    await fetch(`/api/orders/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o))
  }

  useEffect(() => { loadOrders() }, [])

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-black mb-8">Orders</h1>
      <div className="card p-6">
        <OrderTable orders={orders} onStatusChange={handleStatusChange} />
      </div>
    </div>
  )
}
```

- [ ] **Step 7: Commit**

```bash
git add components/admin/ app/admin/
git commit -m "feat: add admin dashboard, product management, and order management"
```

---

## Task 19: Deployment Configuration (Render.com)

**Files:**
- Create: `render.yaml`
- Create: `.env.example`

- [ ] **Step 1: Create `render.yaml`**

```yaml
services:
  - type: web
    name: vibesoles
    runtime: node
    buildCommand: npm install && npm run build && npm run db:migrate
    startCommand: npm start
    envVars:
      - key: DATABASE_URL
        sync: false
      - key: RESEND_API_KEY
        sync: false
      - key: CLOUDINARY_CLOUD_NAME
        sync: false
      - key: CLOUDINARY_API_KEY
        sync: false
      - key: CLOUDINARY_API_SECRET
        sync: false
      - key: SESSION_SECRET
        sync: false
      - key: NEXT_PUBLIC_URL
        sync: false
      - key: NODE_ENV
        value: production
```

- [ ] **Step 2: Create `.env.example`**

```bash
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
RESEND_API_KEY=re_xxxxxxxxxxxx
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
SESSION_SECRET=change_this_to_a_random_32_char_string
NEXT_PUBLIC_URL=https://your-app.onrender.com
```

- [ ] **Step 3: Deploy to Render.com**

1. Push code to GitHub:
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/vibesoles.git
   git push -u origin main
   ```

2. Go to [render.com](https://render.com) → New → Web Service → connect your GitHub repo

3. Render auto-detects `render.yaml`. Set all environment variables in the Render dashboard.

4. Set `NEXT_PUBLIC_URL` to your Render app URL (e.g. `https://vibesoles.onrender.com`)

5. Click "Deploy" — Render runs `npm install && npm run build && npm run db:migrate && npm start`

- [ ] **Step 4: Set admin role in production NeonDB**

After first login with your admin email, run this in the NeonDB console (SQL editor):

```sql
UPDATE users SET role = 'admin' WHERE email = 'your@admin-email.com';
```

- [ ] **Step 5: Verify production**

1. Open your Render URL — homepage should load with gradient hero
2. Go to `/login` — OTP email arrives
3. Go to `/shop` — catalog shows
4. Go to `/admin` — dashboard (after setting admin role)

- [ ] **Step 6: Final commit**

```bash
git add render.yaml .env.example
git commit -m "feat: add Render.com deployment config and env example"
```

---

## Summary

| Task | Feature |
|---|---|
| 1 | Next.js scaffold + all dependencies |
| 2 | Tailwind VibeSoles theme |
| 3 | Drizzle schema + NeonDB migration |
| 4 | Session + OTP utilities |
| 5 | Resend email utility |
| 6 | Auth API routes (send-otp, verify-otp, logout) |
| 7 | Middleware (route protection) |
| 8 | Layout, Navbar, MobileNav, Footer |
| 9 | Login page (two-step OTP UI) |
| 10 | Products API |
| 11 | Product components + Shop catalog page |
| 12 | Product detail page + SizeSelector |
| 13 | Homepage |
| 14 | Cart API + Cart page |
| 15 | Orders API + Checkout page |
| 16 | Account page (order history) |
| 17 | Cloudinary image upload |
| 18 | Admin dashboard + products + orders |
| 19 | Render.com deployment |
