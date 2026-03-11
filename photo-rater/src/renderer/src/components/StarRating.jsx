import { useState } from 'react'

/**
 * StarRating — displays 5 interactive stars.
 * Props:
 *   value    (number 0–5) — current rating
 *   onChange (fn)         — called with new value
 *   size     ('sm'|'md'|'lg') — visual size
 */
export default function StarRating({ value = 0, onChange, size = 'lg' }) {
  const [hovered, setHovered] = useState(0)

  const sizes = { sm: 'text-xl', md: 'text-3xl', lg: 'text-5xl' }
  const gapSizes = { sm: 'gap-1', md: 'gap-2', lg: 'gap-3' }

  const displayValue = hovered || value

  return (
    <div
      className={`flex items-center ${gapSizes[size]}`}
      onMouseLeave={() => setHovered(0)}
      role="group"
      aria-label={`Star rating: ${value} out of 5`}
    >
      {[1, 2, 3, 4, 5].map(star => {
        const filled = star <= displayValue
        return (
          <button
            key={star}
            onClick={() => onChange(star === value ? 0 : star)}  // click same star = clear
            onMouseEnter={() => setHovered(star)}
            className={`
              ${sizes[size]} transition-all duration-75 leading-none
              ${filled
                ? 'text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.6)]'
                : 'text-surface-500 hover:text-amber-300'
              }
              hover:scale-110 active:scale-95
            `}
            title={`${star} star${star !== 1 ? 's' : ''} — press ${star}`}
            aria-label={`${star} star${star !== 1 ? 's' : ''}`}
          >
            {filled ? '★' : '☆'}
          </button>
        )
      })}

      {value > 0 && (
        <button
          onClick={() => onChange(0)}
          className="ml-2 text-xs text-surface-400 hover:text-red-400 transition-colors"
          title="Clear rating (press 0)"
        >
          ✕
        </button>
      )}
    </div>
  )
}
