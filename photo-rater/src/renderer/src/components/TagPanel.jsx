/**
 * TagPanel — shows all available tags as toggleable chips.
 * Props:
 *   available   (string[]) — all defined tags
 *   active      (string[]) — tags currently set on this photo
 *   onToggle    (fn)       — called with tag name when clicked
 */
export default function TagPanel({ available = [], active = [], onToggle }) {
  if (available.length === 0) return null

  return (
    <div className="flex flex-wrap gap-2 justify-center">
      {available.map(tag => {
        const isActive = active.includes(tag)
        return (
          <button
            key={tag}
            onClick={() => onToggle(tag)}
            className={`
              px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-100
              border
              ${isActive
                ? 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.25)]'
                : 'bg-surface-700 border-surface-500 text-surface-300 hover:border-surface-400 hover:text-white'
              }
              active:scale-95
            `}
            title={isActive ? `Remove tag "${tag}"` : `Add tag "${tag}"`}
          >
            {isActive && <span className="mr-1 text-amber-400">✓</span>}
            {tag}
          </button>
        )
      })}
    </div>
  )
}
