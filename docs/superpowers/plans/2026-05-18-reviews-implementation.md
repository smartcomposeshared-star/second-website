# Product Reviews & Star Ratings — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a reviews and star-rating feature to each shoe product detail page — logged-in users can submit, edit, and delete one review per product; guests can read all reviews.

**Architecture:** New `reviews` DB table with a unique constraint on (product_id, user_id). Four API routes handle CRUD. Three client components (`StarRating`, `ReviewForm`, `ReviewSection`) are added under `components/reviews/`. `ReviewSection` is mounted at the bottom of the existing product detail page client component.

**Tech Stack:** Next.js 14 App Router, Drizzle ORM + NeonDB (neon-http), Tailwind CSS, TypeScript.

---

### Task 1: Add `reviews` table to schema and migrate

**Files:**
- Modify: `lib/db/schema.ts`

- [ ] **Step 1: Add `reviews` table to schema**

Open `lib/db/schema.ts`. Add `uniqueIndex` to the import and append the `reviews` table at the bottom:

```ts
import { pgTable, uuid, text, numeric, integer, boolean, timestamp, jsonb, uniqueIndex } from 'drizzle-orm/pg-core'

// ... existing tables unchanged ...

export const reviews = pgTable('reviews', {
  id: uuid('id').primaryKey().defaultRandom(),
  productId: uuid('product_id').references(() => products.id, { onDelete: 'cascade' }).notNull(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  rating: integer('rating').notNull(),
  comment: text('comment'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
}, (t) => ({
  productUserUnique: uniqueIndex('reviews_product_user_idx').on(t.productId, t.userId),
}))
```

- [ ] **Step 2: Generate and apply migration**

```bash
npm run db:generate
npm run db:migrate
```

Expected: migration files created in `drizzle/`, migration applied to NeonDB with no errors.

- [ ] **Step 3: Commit**

```bash
git add lib/db/schema.ts drizzle/
git commit -m "feat: add reviews table to schema"
```

---

### Task 2: Add `/api/me` endpoint

**Files:**
- Create: `app/api/me/route.ts`

- [ ] **Step 1: Create the route**

```ts
import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth/session'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ id: session.user.id, email: session.user.email })
}
```

- [ ] **Step 2: Verify**

With the dev server running, open `http://localhost:3000/api/me` in a browser tab.
- If logged in: should return `{"id":"...","email":"..."}`.
- If not logged in: should return `{"error":"Unauthorized"}` with status 401.

- [ ] **Step 3: Commit**

```bash
git add app/api/me/route.ts
git commit -m "feat: add /api/me endpoint"
```

---

### Task 3: Build `GET` and `POST /api/reviews`

**Files:**
- Create: `app/api/reviews/route.ts`

- [ ] **Step 1: Create the route**

```ts
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { reviews, users } from '@/lib/db/schema'
import { eq, desc } from 'drizzle-orm'
import { getSession } from '@/lib/auth/session'

export async function GET(req: NextRequest) {
  const productId = req.nextUrl.searchParams.get('productId')
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })

  const result = await db
    .select({
      id: reviews.id,
      productId: reviews.productId,
      userId: reviews.userId,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      updatedAt: reviews.updatedAt,
      userEmail: users.email,
    })
    .from(reviews)
    .innerJoin(users, eq(reviews.userId, users.id))
    .where(eq(reviews.productId, productId))
    .orderBy(desc(reviews.createdAt))

  return NextResponse.json(result)
}

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { productId, rating, comment } = await req.json()
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })
  if (!rating || rating < 1 || rating > 5) return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 })

  try {
    const result = await db.insert(reviews).values({
      productId,
      userId: session.user.id,
      rating,
      comment: comment ?? null,
    }).returning()
    return NextResponse.json(result[0], { status: 201 })
  } catch (err: any) {
    if (err.code === '23505') {
      return NextResponse.json({ error: 'You have already reviewed this product' }, { status: 409 })
    }
    throw err
  }
}
```

- [ ] **Step 2: Verify GET**

```bash
curl "http://localhost:3000/api/reviews?productId=PASTE_ANY_PRODUCT_ID_HERE"
```

Expected: `[]` (empty array — no reviews yet).

- [ ] **Step 3: Commit**

```bash
git add app/api/reviews/route.ts
git commit -m "feat: add GET and POST /api/reviews"
```

---

### Task 4: Build `PUT` and `DELETE /api/reviews/[id]`

**Files:**
- Create: `app/api/reviews/[id]/route.ts`

- [ ] **Step 1: Create the route**

```ts
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { reviews } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { getSession } from '@/lib/auth/session'

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { rating, comment } = await req.json()
  if (!rating || rating < 1 || rating > 5) return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 })

  const existing = await db.select().from(reviews).where(eq(reviews.id, params.id)).limit(1)
  if (existing.length === 0) return NextResponse.json({ error: 'Review not found' }, { status: 404 })
  if (existing[0].userId !== session.user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const result = await db.update(reviews)
    .set({ rating, comment: comment ?? null, updatedAt: new Date() })
    .where(eq(reviews.id, params.id))
    .returning()

  return NextResponse.json(result[0])
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const existing = await db.select().from(reviews).where(eq(reviews.id, params.id)).limit(1)
  if (existing.length === 0) return NextResponse.json({ error: 'Review not found' }, { status: 404 })
  if (existing[0].userId !== session.user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  await db.delete(reviews).where(eq(reviews.id, params.id))
  return new NextResponse(null, { status: 204 })
}
```

- [ ] **Step 2: Commit**

```bash
git add app/api/reviews/[id]/route.ts
git commit -m "feat: add PUT and DELETE /api/reviews/[id]"
```

---

### Task 5: Build `StarRating` component

**Files:**
- Create: `components/reviews/StarRating.tsx`

- [ ] **Step 1: Create the component**

```tsx
'use client'

import { useState } from 'react'

type Props = {
  value: number
  onChange?: (n: number) => void
  readOnly?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export default function StarRating({ value, onChange, readOnly = false, size = 'md' }: Props) {
  const [hovered, setHovered] = useState(0)
  const sizeClass = { sm: 'text-base', md: 'text-2xl', lg: 'text-3xl' }[size]
  const display = hovered || value

  return (
    <div className={`flex gap-0.5 ${sizeClass}`}>
      {[1, 2, 3, 4, 5].map(star => (
        <span
          key={star}
          className={readOnly ? 'cursor-default' : 'cursor-pointer'}
          style={{ color: star <= display ? '#f59e0b' : '#d1d5db' }}
          onMouseEnter={() => { if (!readOnly) setHovered(star) }}
          onMouseLeave={() => { if (!readOnly) setHovered(0) }}
          onClick={() => { if (!readOnly) onChange?.(star) }}
        >
          ★
        </span>
      ))}
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/reviews/StarRating.tsx
git commit -m "feat: add StarRating component"
```

---

### Task 6: Build `ReviewForm` component

**Files:**
- Create: `components/reviews/ReviewForm.tsx`

- [ ] **Step 1: Create the component**

```tsx
'use client'

import { useState } from 'react'
import StarRating from './StarRating'

type Props = {
  productId: string
  initial?: { id: string; rating: number; comment: string | null }
  onDone: () => void
  onCancel?: () => void
}

export default function ReviewForm({ productId, initial, onDone, onCancel }: Props) {
  const [rating, setRating] = useState(initial?.rating ?? 0)
  const [comment, setComment] = useState(initial?.comment ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (rating === 0) { setError('Please select a rating'); return }
    setSaving(true)
    setError('')

    const res = initial
      ? await fetch(`/api/reviews/${initial.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rating, comment: comment || null }),
        })
      : await fetch('/api/reviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId, rating, comment: comment || null }),
        })

    setSaving(false)
    if (res.ok) {
      onDone()
    } else if (res.status === 401) {
      window.location.href = '/login'
    } else {
      const data = await res.json()
      setError(data.error ?? 'Something went wrong')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-purple-50 border border-purple-200 rounded-2xl p-5">
      <h3 className="font-bold text-gray-900 mb-4">{initial ? 'Edit Your Review' : 'Write a Review'}</h3>
      <div className="mb-4">
        <label className="block text-sm font-semibold mb-2">
          Your rating <span className="text-red-500">*</span>
        </label>
        <StarRating value={rating} onChange={setRating} size="lg" />
      </div>
      <div className="mb-4">
        <label className="block text-sm font-semibold mb-2">
          Comment <span className="text-gray-400 font-normal">(optional)</span>
        </label>
        <textarea
          className="input"
          rows={3}
          maxLength={500}
          placeholder="Share your thoughts about this shoe..."
          value={comment}
          onChange={e => setComment(e.target.value)}
        />
        <p className="text-xs text-gray-400 mt-1">{comment.length}/500</p>
      </div>
      {error && <p className="text-red-600 text-sm mb-3">{error}</p>}
      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving...' : initial ? 'Update Review' : 'Submit Review'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-outline">Cancel</button>
        )}
      </div>
    </form>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/reviews/ReviewForm.tsx
git commit -m "feat: add ReviewForm component"
```

---

### Task 7: Build `ReviewSection` component

**Files:**
- Create: `components/reviews/ReviewSection.tsx`

- [ ] **Step 1: Create the component**

```tsx
'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import StarRating from './StarRating'
import ReviewForm from './ReviewForm'

type Review = {
  id: string
  productId: string
  userId: string
  rating: number
  comment: string | null
  createdAt: string
  userEmail: string
}

function displayName(email: string) {
  const local = email.split('@')[0].split(/[._]/)[0]
  return local.charAt(0).toUpperCase() + local.slice(1)
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function ReviewSection({ productId }: { productId: string }) {
  const [reviewList, setReviewList] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)

  async function loadReviews() {
    setLoading(true)
    try {
      const res = await fetch(`/api/reviews?productId=${productId}`)
      if (res.ok) setReviewList(await res.json())
      else setFetchError('Failed to load reviews.')
    } catch {
      setFetchError('Failed to load reviews.')
    }
    setLoading(false)
  }

  useEffect(() => {
    loadReviews()
    fetch('/api/me').then(r => {
      if (r.ok) {
        r.json().then(d => { setCurrentUserId(d.id); setIsLoggedIn(true) })
      } else {
        setIsLoggedIn(false)
      }
    }).catch(() => setIsLoggedIn(false))
  }, [productId])

  async function handleDelete(id: string) {
    if (!confirm('Delete your review?')) return
    await fetch(`/api/reviews/${id}`, { method: 'DELETE' })
    loadReviews()
  }

  const avgRating = reviewList.length > 0
    ? reviewList.reduce((sum, r) => sum + r.rating, 0) / reviewList.length
    : 0

  const ratingCounts = [5, 4, 3, 2, 1].map(n => ({
    star: n,
    count: reviewList.filter(r => r.rating === n).length,
  }))

  const myReview = currentUserId ? reviewList.find(r => r.userId === currentUserId) : undefined

  return (
    <div className="mt-16 pt-12 border-t border-gray-200">
      <h2 className="text-2xl font-black mb-8">Reviews</h2>

      {reviewList.length > 0 && (
        <div className="flex items-center gap-8 mb-10 p-6 bg-gray-50 rounded-2xl">
          <div className="text-center shrink-0">
            <div className="text-5xl font-black text-gray-900 leading-none">{avgRating.toFixed(1)}</div>
            <div className="mt-1"><StarRating value={Math.round(avgRating)} readOnly size="md" /></div>
            <div className="text-sm text-gray-500 mt-1">
              {reviewList.length} review{reviewList.length !== 1 ? 's' : ''}
            </div>
          </div>
          <div className="flex-1 space-y-1.5">
            {ratingCounts.map(({ star, count }) => (
              <div key={star} className="flex items-center gap-2 text-sm text-gray-600">
                <span className="w-6 text-right shrink-0">{star}★</span>
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-purple-600 h-2 rounded-full transition-all"
                    style={{ width: reviewList.length ? `${(count / reviewList.length) * 100}%` : '0%' }}
                  />
                </div>
                <span className="w-4 shrink-0">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {isLoggedIn === false && (
        <p className="mb-8 text-gray-600">
          <Link href="/login" className="text-purple-600 font-semibold hover:underline">Log in</Link>
          {' '}to leave a review.
        </p>
      )}
      {isLoggedIn === true && !myReview && (
        <div className="mb-8">
          <ReviewForm
            productId={productId}
            onDone={() => { setEditingId(null); loadReviews() }}
          />
        </div>
      )}

      {loading ? (
        <p className="text-gray-400">Loading reviews...</p>
      ) : fetchError ? (
        <p className="text-red-500">
          {fetchError}{' '}
          <button onClick={() => { setFetchError(''); loadReviews() }} className="text-purple-600 underline">
            Retry
          </button>
        </p>
      ) : reviewList.length === 0 ? (
        <p className="text-gray-500">No reviews yet. Be the first!</p>
      ) : (
        <div className="space-y-4">
          {reviewList.map(review => (
            <div key={review.id} className="card p-5">
              {editingId === review.id ? (
                <ReviewForm
                  productId={productId}
                  initial={{ id: review.id, rating: review.rating, comment: review.comment }}
                  onDone={() => { setEditingId(null); loadReviews() }}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <StarRating value={review.rating} readOnly size="md" />
                      <p className="font-bold text-gray-900 mt-1">{displayName(review.userEmail)}</p>
                    </div>
                    {review.userId === currentUserId && (
                      <div className="flex gap-2 shrink-0">
                        <button
                          onClick={() => setEditingId(review.id)}
                          className="text-sm text-purple-600 font-semibold border border-purple-200 px-3 py-1 rounded-full hover:bg-purple-50 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(review.id)}
                          className="text-sm text-red-500 font-semibold border border-red-200 px-3 py-1 rounded-full hover:bg-red-50 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                  {review.comment && <p className="text-gray-600 mt-3">{review.comment}</p>}
                  <p className="text-xs text-gray-400 mt-2">{formatDate(review.createdAt)}</p>
                </>
              )}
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
git add components/reviews/ReviewSection.tsx
git commit -m "feat: add ReviewSection component"
```

---

### Task 8: Wire `ReviewSection` into the product detail page

**Files:**
- Modify: `app/shop/[slug]/page.tsx`

- [ ] **Step 1: Add the import and mount the component**

At the top of `app/shop/[slug]/page.tsx`, add the import:

```tsx
import ReviewSection from '@/components/reviews/ReviewSection'
```

Inside the return statement, add `<ReviewSection>` after the closing `</div>` of the product grid (the `grid md:grid-cols-2 gap-12` div), still inside the outer container div:

```tsx
return (
  <div className="max-w-6xl mx-auto px-4 py-12">
    <div className="grid md:grid-cols-2 gap-12">
      {/* ... existing product image and details ... */}
    </div>
    <ReviewSection productId={product.id} />
  </div>
)
```

- [ ] **Step 2: Verify in browser**

1. Open any product page, e.g. `http://localhost:3000/shop/air-boost-360`
2. Scroll to the bottom — the "Reviews" section should appear with "No reviews yet. Be the first!"
3. If not logged in: should see "Log in to leave a review" link
4. Log in, return to the product page — should see the "Write a Review" form with star picker
5. Submit a 5-star review — it should appear in the list with Edit/Delete buttons
6. Click Edit — the card replaces with the pre-filled form
7. Update the review — the card updates
8. Click Delete — confirm dialog, review is removed and the form reappears

- [ ] **Step 3: Commit**

```bash
git add app/shop/[slug]/page.tsx
git commit -m "feat: mount ReviewSection on product detail page"
```
