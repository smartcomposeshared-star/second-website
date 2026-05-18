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
