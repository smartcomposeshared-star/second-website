# VibeSoles — Claude Code Guide

## What This Project Is

VibeSoles is a full-stack sneaker e-commerce shop. Next.js 14 App Router, NeonDB (PostgreSQL) via Drizzle ORM, passwordless OTP auth via Resend, Cloudinary for images, deployed to Render.com.

## Commands

```bash
npm run dev          # Start dev server at http://localhost:3000
npm run build        # Production build
npm run db:generate  # Generate Drizzle migration from schema changes
npm run db:migrate   # Apply migrations to NeonDB
npm run db:studio    # Open Drizzle Studio (visual DB browser)
npm run seed         # Seed demo products (uploads assets/shoes.png to Cloudinary as placeholder)
npx tsc --noEmit     # TypeScript type check (no test suite configured)
```

## Architecture

**Runtime split:**
- `middleware.ts` runs on the **Edge runtime** — uses `@neondatabase/serverless` with raw SQL only. Do NOT import Drizzle or any Node.js-only modules here.
- All other server code (API routes, Server Components) runs on **Node.js runtime** — use Drizzle via `@/lib/db`.

**Auth flow:**
- User enters email → `POST /api/auth/send-otp` generates a 6-digit OTP (via `crypto.randomInt`), stores in `otp_codes` table with 10-min expiry, sends via Resend
- User enters code → `POST /api/auth/verify-otp` validates OTP, upserts user, creates session in DB, sets `vibesoles_session` httpOnly cookie
- Sessions are DB-persisted (not JWT). `getSession()` in `lib/auth/session.ts` reads the cookie and joins sessions + users.
- Admin role is set manually in DB: `UPDATE users SET role = 'admin' WHERE email = '...'`

**Route protection:**
- Middleware protects `/account/*` (any logged-in user) and `/admin/*` (role = admin)
- Server Components like `app/account/page.tsx` also call `getSession()` and `redirect()` as defense-in-depth

## Key Files

| File | Purpose |
|---|---|
| `lib/db/schema.ts` | All Drizzle table definitions — source of truth for DB shape |
| `lib/auth/session.ts` | `getSession()`, `createSession()`, `deleteSession()` |
| `lib/auth/otp.ts` | `generateOTPCode()`, `saveOTP()`, `verifyOTP()` |
| `lib/email/resend.ts` | `sendOTPEmail()`, `sendOrderConfirmationEmail()` |
| `lib/cloudinary/upload.ts` | `uploadImage(buffer, filename)` → Cloudinary URL |
| `middleware.ts` | Edge middleware — session check via raw Neon SQL |
| `app/api/orders/route.ts` | POST fetches cart prices from DB (never trusts client) |
| `app/api/me/route.ts` | GET returns `{ id, email }` for current session user (or 401) |
| `app/api/reviews/route.ts` | GET (public, by productId) + POST (auth, one per user per product) |
| `app/api/reviews/[id]/route.ts` | PUT + DELETE — ownership-checked edit/delete |
| `components/reviews/StarRating.tsx` | Interactive star picker (hover + click) + read-only display |
| `components/reviews/ReviewForm.tsx` | Submit/edit form — POST for new, PUT for edit |
| `components/reviews/ReviewSection.tsx` | Full reviews section: avg rating, bar chart, list, edit/delete |

## Database Schema (tables)

- `users` — id, email, role (`user` | `admin`)
- `otp_codes` — email, code, expires_at, used
- `sessions` — user_id, token, expires_at
- `products` — name, slug, price, brand, category, sizes (jsonb), images (jsonb)
- `cart_items` — user_id, product_id, size, quantity
- `orders` — user_id, status, total, shipping_address (jsonb)
- `order_items` — order_id, product_id, size, quantity, price_at_purchase
- `reviews` — product_id (FK cascade), user_id (FK cascade), rating (1–5), comment (nullable), created_at, updated_at; UNIQUE (product_id, user_id)

`sizes` jsonb shape: `[{ size: "42", stock: 5 }, ...]`
`images` jsonb shape: `["https://res.cloudinary.com/..."]`

## Conventions

- **Server Components** fetch from DB directly via `db` from `@/lib/db`
- **Client Components** fetch via API routes (`/api/*`)
- CSS utility classes `.btn-primary`, `.btn-outline`, `.card`, `.input` are defined in `app/globals.css`
- `bg-brand-gradient` is a custom Tailwind `backgroundImage` (purple→pink) — use with `bg-clip-text text-transparent` for gradient text
- `formatPrice(price)` → `"$X.XX"` (handles string or number)
- `generateSlug(name)` → URL-safe slug — used when creating products

## Environment Variables

All required vars are in `.env.example`. For local dev copy to `.env.local`.

| Var | Where to get it |
|---|---|
| `DATABASE_URL` | NeonDB dashboard → Connection string (pooled) |
| `RESEND_API_KEY` | resend.com → API Keys |
| `RESEND_FROM_EMAIL` | A Resend-verified sender address |
| `CLOUDINARY_*` | Cloudinary dashboard → API Keys |
| `SESSION_SECRET` | Any random 32+ char string |
| `NEXT_PUBLIC_URL` | `http://localhost:3000` locally, Render URL in prod |

## Adding a New Feature

1. If it needs a new table: update `lib/db/schema.ts`, run `npm run db:generate && npm run db:migrate`
2. Add API route under `app/api/`
3. Add page under `app/`
4. Protect routes in `middleware.ts` matcher if needed
5. Run `npx tsc --noEmit` to verify no type errors before committing

## Known Limitations

- No stock decrement on order placement — stock numbers in `products.sizes` are not reduced when an order is placed. Add this to `POST /api/orders` if needed.
- No guest checkout — users must be logged in to add to cart or place orders.
- No review moderation — all reviews are public immediately; no admin controls for reviews.
- `RESEND_FROM_EMAIL` must be a domain verified in Resend for production emails to deliver. During development, use `onboarding@resend.dev` (only delivers to your Resend account's verified email).
