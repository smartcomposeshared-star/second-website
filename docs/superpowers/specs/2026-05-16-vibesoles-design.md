# VibeSoles — Shoe Shop Website Design Spec

**Date:** 2026-05-16  
**Type:** Full-stack e-commerce web application  
**Category:** Sneakers / Streetwear

---

## Overview

VibeSoles is a vibrant sneaker streetwear e-commerce shop. It features a full product catalog, shopping cart, cash-on-delivery checkout, OTP-based email authentication, order history, and an admin panel for managing products and orders.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14 (App Router) |
| Database | NeonDB (PostgreSQL, serverless) |
| ORM | Drizzle ORM + @neondatabase/serverless driver |
| Auth / OTP | Custom OTP flow via Resend |
| Email | Resend |
| Image storage | Cloudinary (free tier) |
| Styling | Tailwind CSS |
| Deployment | Render.com (single Web Service) |

---

## Visual Design

- **Style:** Vibrant & Energetic — streetwear hype aesthetic
- **Primary:** purple-600 → pink-500 gradient
- **Accent:** yellow-400
- **Background:** white / gray-50
- **Text:** gray-900
- **Buttons:** gradient background, white text, rounded-full
- **Cards:** white with purple border on hover
- **Typography:** Bold uppercase for headings, clean sans-serif body
- **Mobile:** Single-column layout, bottom nav bar at mobile breakpoints
- **Responsive breakpoints:** 375px minimum (iPhone SE), sm/md/lg Tailwind

---

## Pages & Routes

```
/                        → Homepage: hero banner, featured drops, categories
/shop                    → Product catalog with filters (size, brand, price, category)
/shop/[slug]             → Product detail: images, description, size selector, add to cart
/cart                    → Cart: items, sizes, quantities, subtotal
/checkout                → Checkout: order summary → shipping address → confirmation
/login                   → OTP login: email entry (step 1) + code verification (step 2)
/account                 → Order history, profile details (protected)
/admin                   → Admin dashboard: stats, recent orders (protected, role=admin)
/admin/products          → Product management: list, add, edit, delete
/admin/orders            → Order management: list, view, update status
```

### API Routes

```
POST /api/auth/send-otp      → Send OTP email via Resend
POST /api/auth/verify-otp    → Verify code, create session, set cookie
POST /api/auth/logout        → Delete session, clear cookie

GET  /api/products           → List products (with filters)
POST /api/products           → Create product (admin only)
PUT  /api/products/[id]      → Update product (admin only)
DELETE /api/products/[id]    → Delete product (admin only)

GET  /api/cart               → Get current user's cart
POST /api/cart               → Add item to cart
DELETE /api/cart/[id]        → Remove item from cart

GET  /api/orders             → Get user's orders (or all orders for admin)
POST /api/orders             → Create order from cart (checkout)
PUT  /api/orders/[id]        → Update order status (admin only)
```

---

## Middleware & Route Protection

Next.js middleware runs on every request:
- `/account/*` — requires valid session cookie; redirects to `/login` if missing
- `/admin/*` — requires session + `role === 'admin'`; non-admin redirected to `/`
- Admin-only API handlers (create/update/delete products, update order status) return 401/403 for unauthenticated/unauthorized requests — checked within each route handler, not a separate URL prefix

---

## Database Schema (Drizzle)

```sql
users
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid()
  email       text UNIQUE NOT NULL
  role        text NOT NULL DEFAULT 'user'  -- 'user' | 'admin'
  created_at  timestamp DEFAULT now()

otp_codes
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid()
  email       text NOT NULL
  code        text NOT NULL
  expires_at  timestamp NOT NULL
  used        boolean DEFAULT false

sessions
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid()
  user_id     uuid REFERENCES users(id) ON DELETE CASCADE
  token       text UNIQUE NOT NULL
  expires_at  timestamp NOT NULL

products
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid()
  name        text NOT NULL
  slug        text UNIQUE NOT NULL
  description text
  price       numeric(10,2) NOT NULL
  brand       text
  category    text
  sizes       jsonb NOT NULL DEFAULT '[]'   -- [{size:"42", stock:5}, ...]
  images      jsonb NOT NULL DEFAULT '[]'   -- ["https://cloudinary.com/..."]
  created_at  timestamp DEFAULT now()

cart_items
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid()
  user_id     uuid REFERENCES users(id) ON DELETE CASCADE
  product_id  uuid REFERENCES products(id) ON DELETE CASCADE
  size        text NOT NULL
  quantity    integer NOT NULL DEFAULT 1
  created_at  timestamp DEFAULT now()

orders
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid()
  user_id          uuid REFERENCES users(id)
  status           text NOT NULL DEFAULT 'pending'  -- pending|confirmed|shipped|delivered
  total            numeric(10,2) NOT NULL
  shipping_address jsonb NOT NULL   -- {name, address, city, phone}
  created_at       timestamp DEFAULT now()

order_items
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid()
  order_id           uuid REFERENCES orders(id) ON DELETE CASCADE
  product_id         uuid REFERENCES products(id)
  size               text NOT NULL
  quantity           integer NOT NULL
  price_at_purchase  numeric(10,2) NOT NULL
```

---

## Auth Flow (OTP via Resend)

1. User enters email on `/login` step 1
2. `POST /api/auth/send-otp` — generates 6-digit code, stores in `otp_codes` with 10-min expiry; Resend fires the email
3. Rate limit: max 3 OTP sends per email per 15 minutes
4. User enters code on `/login` step 2
5. `POST /api/auth/verify-otp` — validates code (not expired, not used, matches); marks as used
6. Upserts user row (creates on first login)
7. Creates session row (30-day expiry), sets `httpOnly; Secure; SameSite=Lax` cookie `vibesoles_session`
8. Logout: deletes session row + clears cookie

**Security:** Code is single-use, 6 digits, 10-min TTL. Session cookie is httpOnly. Admin role set manually in DB only.

---

## Cart Behaviour

- Cart stored in `cart_items` table (DB-persisted, syncs across devices)
- Guest users: cart held in `localStorage`; merged into DB on login
- Adding to cart requires size selection; blocks if size is out of stock
- Cart cleared after successful order creation

---

## Checkout Flow (Cash on Delivery)

```
Step 1: Review order summary (items, sizes, quantities, subtotal)
Step 2: Enter shipping address (name, full address, city, phone number)
Step 3: Confirm order → POST /api/orders → order created with status 'pending'
Step 4: Confirmation screen with order ID
```

Confirmation email sent to user via Resend after order creation.

---

## Admin Panel

| Page | Features |
|---|---|
| `/admin` | Total orders, revenue, pending count, recent orders |
| `/admin/products` | List, add, edit, delete products; Cloudinary image upload |
| `/admin/orders` | List all orders; view items + address; update status |

Order statuses: `pending → confirmed → shipped → delivered`

---

## Deployment (Render.com)

**Service type:** Web Service (Node.js)  
**Build command:** `npm run build`  
**Start command:** `npm start`  

**Environment variables:**
```
DATABASE_URL          NeonDB connection string (pooled)
RESEND_API_KEY        Resend API key
CLOUDINARY_CLOUD_NAME Cloudinary cloud name
CLOUDINARY_API_KEY    Cloudinary API key
CLOUDINARY_API_SECRET Cloudinary API secret
SESSION_SECRET        Random 32-char secret for session signing
NEXT_PUBLIC_URL       https://your-app.onrender.com
```

**DB migrations:** `npm run db:migrate` runs Drizzle migrations on each deploy via Render's pre-deploy command.

---

## Mobile Responsiveness

- Tailwind CSS responsive utilities (sm / md / lg breakpoints)
- Minimum tested width: 375px (iPhone SE)
- Mobile layout: single-column, bottom navigation bar
- Tablet+: sidebar filters on `/shop`, grid product layout (2–4 columns)
- Touch-friendly tap targets (min 44×44px)
