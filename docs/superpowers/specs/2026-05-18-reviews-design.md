# Product Reviews & Star Ratings — Design Spec

**Date:** 2026-05-18
**Status:** Approved

---

## Overview

Add a reviews and star-rating feature to each shoe product detail page. Users who are logged in can leave one review per product (1–5 stars + optional comment), edit it, or delete it. Reviews appear in a full-width section below the product grid, along with an average rating summary.

---

## Constraints

- Login required to submit, edit, or delete a review
- One review per user per product (enforced at DB level via unique constraint)
- Guests can read all reviews
- Users can only edit/delete their own reviews

---

## Database

New table added to `lib/db/schema.ts`:

```ts
reviews
  id          uuid, PK, defaultRandom()
  product_id  uuid, FK → products.id, onDelete: cascade, notNull
  user_id     uuid, FK → users.id, onDelete: cascade, notNull
  rating      integer, notNull  // 1–5
  comment     text, nullable
  created_at  timestamp, defaultNow()
  updated_at  timestamp, defaultNow()

  UNIQUE (product_id, user_id)
```

After schema change: run `npm run db:generate && npm run db:migrate`.

---

## API Routes

### `GET /api/reviews?productId=<id>`
- Public — no auth required
- Returns all reviews for the product, joined with `users.email` for display name
- Response: `[{ id, productId, userId, rating, comment, createdAt, updatedAt, userEmail }]`

### `POST /api/reviews`
- Auth required
- Body: `{ productId, rating, comment? }`
- Validates: `rating` is integer 1–5, `productId` is present
- Returns 409 if user already has a review for this product
- Returns the created review

### `PUT /api/reviews/[id]`
- Auth required
- Body: `{ rating, comment? }`
- Returns 403 if review does not belong to the session user
- Returns the updated review

### `DELETE /api/reviews/[id]`
- Auth required
- Returns 403 if review does not belong to the session user
- Returns 204 on success

---

## UI Components

All new files under `components/reviews/`:

### `StarRating.tsx`
Reusable star picker component.
- Props: `value: number`, `onChange?: (n: number) => void`, `readOnly?: boolean`
- Interactive mode: hover previews the rating, click sets it
- Read-only mode: renders filled/empty stars based on `value` (used in review cards and summary)

### `ReviewForm.tsx`
Inline form for submitting or editing a review.
- Props: `productId: string`, `initial?: { id, rating, comment }`, `onDone: () => void`
- Star picker (required) + comment textarea (optional, max 500 chars)
- Submit button calls `POST /api/reviews` (new) or `PUT /api/reviews/[id]` (edit)
- Shows inline error messages (e.g. "Please select a rating")
- On success, calls `onDone()` to refresh the list

### `ReviewSection.tsx`
Client component rendered at the bottom of the product detail page.
- Props: `productId: string`
- Fetches reviews from `GET /api/reviews?productId=xxx` on mount
- Computes and displays average rating + per-star bar chart
- If logged in and no review yet: shows `ReviewForm`
- If logged in and review exists: shows the user's review with Edit/Delete buttons; clicking Edit swaps the card for `ReviewForm` pre-filled with existing data
- If not logged in: shows "Log in to leave a review" link → `/login`
- Review list shows: star rating, reviewer first name (derived from email), comment, date

---

## Product Detail Page Changes

`app/shop/[slug]/page.tsx` — add one line below the existing product grid div:

```tsx
<ReviewSection productId={product.id} />
```

No other changes to the product page.

---

## Layout

- `ReviewSection` sits below the `<div className="grid md:grid-cols-2 gap-12">` product grid
- Separated by a top margin (`mt-16`) and a subtle divider
- Full page width (inherits the `max-w-6xl mx-auto px-4` container from the page)

---

## Error Handling

- Network errors on fetch: show a "Failed to load reviews" message with a retry button
- Submit errors: shown inline below the form
- 401 on form submit (session expired): redirect to `/login`
- 403 on edit/delete: show "You can only edit your own reviews"
- 409 on duplicate submit: show "You've already reviewed this product"

---

## Out of Scope

- Review moderation / admin controls
- Sorting or filtering reviews
- Pagination (show all reviews for now)
- Reporting/flagging reviews
- Stock decrement on purchase (separate known limitation)
