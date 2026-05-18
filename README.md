# VibeSoles

A full-stack sneaker and streetwear e-commerce shop built with Next.js 14, NeonDB, and Resend.

## Features

- **OTP Login** — passwordless email authentication via Resend (6-digit code, 10-min TTL)
- **Product Catalog** — browse by category and brand with live filters
- **Shopping Cart** — DB-persisted cart, syncs across devices
- **Checkout** — cash-on-delivery with email order confirmation
- **Order History** — view past orders and status in My Account
- **Product Reviews** — star ratings (1–5) + comments per product; one review per user; edit and delete your own
- **Admin Panel** — manage products (with Cloudinary image upload) and update order statuses
- **Mobile Responsive** — bottom nav bar, single-column layouts on mobile

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14 (App Router) |
| Database | NeonDB (PostgreSQL, serverless) |
| ORM | Drizzle ORM |
| Auth | Custom OTP via Resend |
| Images | Cloudinary |
| Styling | Tailwind CSS |
| Deployment | Render.com |

## Getting Started

### 1. Clone and install

```bash
git clone https://github.com/smartcomposeshared-star/second-website.git
cd second-website
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

```
DATABASE_URL=        # NeonDB connection string (Settings → Connection string)
RESEND_API_KEY=      # Resend API key (resend.com → API Keys)
RESEND_FROM_EMAIL=   # Verified sender e.g. "VibeSoles <hello@yourdomain.com>"
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
SESSION_SECRET=      # Any random 32+ char string
NEXT_PUBLIC_URL=http://localhost:3000
```

### 3. Run database migrations

```bash
npm run db:migrate
```

### 4. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Set yourself as admin

After your first login, run this in the NeonDB SQL editor:

```sql
UPDATE users SET role = 'admin' WHERE email = 'your@email.com';
```

Then go to [http://localhost:3000/admin](http://localhost:3000/admin) to add products.

## Project Structure

```
app/
  page.tsx                  Homepage
  shop/page.tsx             Product catalog
  shop/[slug]/page.tsx      Product detail
  cart/page.tsx             Cart
  checkout/page.tsx         Checkout
  login/page.tsx            OTP login
  account/page.tsx          Order history (protected)
  admin/                    Admin panel (protected, role=admin)
  api/                      Route handlers

components/
  layout/                   Navbar, MobileNav, Footer
  products/                 ProductCard, ProductGrid, ProductFilters, ProductList, SizeSelector
  reviews/                  StarRating, ReviewForm, ReviewSection
  cart/                     CartItem, CartSummary
  checkout/                 ShippingForm, OrderSummary
  admin/                    ProductForm, ProductTable, OrderTable

lib/
  db/                       Drizzle client + schema
  auth/                     OTP + session utilities
  email/                    Resend email templates
  cloudinary/               Image upload helper
  utils.ts                  cn(), formatPrice(), generateSlug()

middleware.ts               Protects /account and /admin routes
```

## Deployment (Render.com)

1. Push to GitHub
2. Go to [render.com](https://render.com) → New → Web Service → connect your repo
3. Render auto-detects `render.yaml`
4. Add all env vars from `.env.example` in the Render dashboard
5. Set `NEXT_PUBLIC_URL` to your Render app URL (e.g. `https://vibesoles.onrender.com`)
6. Deploy — Render runs migrations automatically on each deploy

## Database Scripts

```bash
npm run db:generate   # Generate migration files from schema changes
npm run db:migrate    # Apply migrations to NeonDB
npm run db:studio     # Open Drizzle Studio (visual DB browser)
npm run seed          # Seed demo products with placeholder images (uses assets/shoes.png)
```

## Order Statuses

`pending` → `confirmed` → `shipped` → `delivered`

Updated from the admin orders page.
