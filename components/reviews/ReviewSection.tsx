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
    const res = await fetch(`/api/reviews/${id}`, { method: 'DELETE' })
    if (!res.ok) { setFetchError('Failed to delete review. Please try again.'); return }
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
