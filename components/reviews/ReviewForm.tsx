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
      try {
        const data = await res.json()
        setError(data.error ?? 'Something went wrong')
      } catch {
        setError('Something went wrong')
      }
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
