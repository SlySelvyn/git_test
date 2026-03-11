import { useState, useEffect, useCallback, useRef } from 'react'
import StarRating from './StarRating'
import TagPanel   from './TagPanel'
import { basename } from '../utils'

/**
 * PhotoViewer — the main rating screen.
 * Shows one photo at a time, large. Rating controls at the bottom.
 * Keyboard: ← → (nav), 0–5 (stars), Escape (back to setup-ish)
 */
export default function PhotoViewer({
  photos, index, ratings, tags,
  onNext, onPrev, onGoTo,
  onSetStars, onToggleTag,
  onExport, onNewSession
}) {
  const [imageData,  setImageData]  = useState(null)   // base64 data URL
  const [imageInfo,  setImageInfo]  = useState(null)   // { filename, ext, width, height, sizeBytes }
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState(null)
  const [showInfo,   setShowInfo]   = useState(false)
  const loadingRef  = useRef(false)
  const currentPath = photos[index] ?? null

  const currentRating = ratings[currentPath] ?? { stars: 0, tags: [] }
  const ratedCount    = Object.values(ratings).filter(r => r.stars > 0 || r.tags?.length > 0).length

  // ── Load image whenever the current path changes ───────────────────────────
  useEffect(() => {
    if (!currentPath) return
    let cancelled = false
    loadingRef.current = true

    async function load() {
      setLoading(true)
      setError(null)
      setImageData(null)

      const [imgResult, infoResult] = await Promise.all([
        window.api.loadImage(currentPath),
        window.api.getImageInfo(currentPath)
      ])

      if (cancelled) return

      if (imgResult.ok) {
        setImageData(imgResult.dataURL)
      } else {
        setError(imgResult.error || 'Could not load image')
      }

      if (infoResult.ok) {
        setImageInfo(infoResult)
      }

      setLoading(false)
      loadingRef.current = false
    }

    load()
    return () => { cancelled = true }
  }, [currentPath])

  // ── Keyboard handler ───────────────────────────────────────────────────────
  const handleKey = useCallback((e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return

    switch (e.key) {
      case 'ArrowRight': case ' ':
        e.preventDefault(); onNext(); break
      case 'ArrowLeft':
        e.preventDefault(); onPrev(); break
      case '1': case '2': case '3': case '4': case '5':
        if (currentPath) onSetStars(currentPath, parseInt(e.key))
        break
      case '0':
        if (currentPath) onSetStars(currentPath, 0)
        break
      case 'i': case 'I':
        setShowInfo(v => !v)
        break
      default: break
    }
  }, [currentPath, onNext, onPrev, onSetStars])

  useEffect(() => {
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [handleKey])

  if (!currentPath) {
    return (
      <div className="h-screen bg-surface-900 flex items-center justify-center text-surface-300">
        No photos found.
      </div>
    )
  }

  const progress = ((index + 1) / photos.length * 100).toFixed(1)

  return (
    <div className="h-screen bg-surface-900 flex flex-col overflow-hidden">

      {/* ── Top bar ──────────────────────────────────────────────────────────── */}
      <header className="flex items-center justify-between px-5 py-3
                         bg-surface-800 border-b border-surface-700 flex-shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-white font-semibold text-sm">
            {index + 1} <span className="text-surface-400">/ {photos.length}</span>
          </span>
          <span className="text-xs text-surface-400">
            {ratedCount} rated
          </span>
          {/* Progress bar */}
          <div className="w-32 h-1.5 bg-surface-600 rounded-full overflow-hidden">
            <div
              className="h-full bg-amber-400 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-xs text-surface-400">{progress}%</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowInfo(v => !v)}
            className={`px-3 py-1.5 rounded-md text-xs transition-colors
              ${showInfo ? 'bg-surface-600 text-white' : 'text-surface-400 hover:text-white hover:bg-surface-700'}`}
            title="Toggle photo info (I)"
          >
            ⓘ Info
          </button>
          <button
            onClick={onExport}
            className="px-3 py-1.5 rounded-md bg-amber-500/10 hover:bg-amber-500/20
                       text-amber-400 hover:text-amber-300 text-xs transition-colors
                       border border-amber-500/20"
          >
            Export & Organize →
          </button>
          <button
            onClick={onNewSession}
            className="px-3 py-1.5 rounded-md text-surface-400 hover:text-white
                       hover:bg-surface-700 text-xs transition-colors"
            title="Start a new session"
          >
            New Session
          </button>
        </div>
      </header>

      {/* ── Photo area ───────────────────────────────────────────────────────── */}
      <div className="flex-1 relative overflow-hidden flex items-center justify-center bg-black">

        {loading && (
          <div className="flex flex-col items-center gap-3 text-surface-400">
            <div className="w-10 h-10 border-2 border-surface-600 border-t-amber-400
                            rounded-full animate-spin" />
            <span className="text-sm">Loading{imageInfo?.ext ? ` ${imageInfo.ext}` : ''}…</span>
          </div>
        )}

        {error && !loading && (
          <div className="flex flex-col items-center gap-3 text-center px-8">
            <span className="text-5xl">⚠️</span>
            <p className="text-red-400 text-sm font-medium">Could not load this file</p>
            <p className="text-surface-400 text-xs max-w-sm">{error}</p>
            <p className="text-surface-500 text-xs font-mono">{basename(currentPath)}</p>
          </div>
        )}

        {imageData && !loading && (
          <img
            key={currentPath}
            src={imageData}
            alt={basename(currentPath)}
            className="max-w-full max-h-full object-contain photo-fade"
            draggable={false}
          />
        )}

        {/* ── Floating photo info overlay ──────────────────────────────────── */}
        {showInfo && imageInfo && (
          <div className="absolute top-4 left-4 bg-black/70 backdrop-blur-sm
                          rounded-xl p-4 text-xs text-white space-y-1.5 max-w-xs
                          border border-white/10 animate-fade-in">
            <p className="font-semibold text-sm mb-2 truncate">{imageInfo.filename}</p>
            {imageInfo.ext     && <InfoRow label="Format" value={imageInfo.ext} />}
            {imageInfo.width   && <InfoRow label="Dimensions" value={`${imageInfo.width} × ${imageInfo.height}`} />}
            {imageInfo.sizeBytes && <InfoRow label="Size" value={formatBytes(imageInfo.sizeBytes)} />}
            <InfoRow label="Path" value={imageInfo.folder} mono truncate />
          </div>
        )}

        {/* ── Arrow navigation buttons ─────────────────────────────────────── */}
        <NavButton direction="left"  onClick={onPrev} disabled={index === 0} />
        <NavButton direction="right" onClick={onNext} disabled={index === photos.length - 1} />

        {/* ── Current rating badge (top-right) ─────────────────────────────── */}
        {currentRating.stars > 0 && (
          <div className="absolute top-4 right-4 flex items-center gap-1
                          bg-black/60 backdrop-blur-sm rounded-full px-3 py-1.5
                          border border-amber-400/30">
            {'★'.repeat(currentRating.stars)}
            <span className="text-amber-400 ml-1 font-bold text-xs">
              {currentRating.stars}/5
            </span>
          </div>
        )}
      </div>

      {/* ── Bottom controls bar ──────────────────────────────────────────────── */}
      <footer className="flex-shrink-0 bg-surface-800 border-t border-surface-700
                         px-6 py-4 space-y-3">

        {/* Filename */}
        <div className="text-center">
          <p className="text-sm text-white font-medium truncate">
            {imageInfo?.filename ?? basename(currentPath)}
          </p>
        </div>

        {/* Stars */}
        <div className="flex justify-center">
          <StarRating
            value={currentRating.stars}
            onChange={stars => onSetStars(currentPath, stars)}
            size="lg"
          />
        </div>

        {/* Tags */}
        <TagPanel
          available={tags}
          active={currentRating.tags}
          onToggle={tag => onToggleTag(currentPath, tag)}
        />

        {/* Keyboard hint */}
        <div className="flex justify-center gap-6 text-xs text-surface-500 pt-1">
          <span><kbd className="font-mono bg-surface-700 px-1 rounded">←→</kbd> Navigate</span>
          <span><kbd className="font-mono bg-surface-700 px-1 rounded">1–5</kbd> Rate</span>
          <span><kbd className="font-mono bg-surface-700 px-1 rounded">0</kbd> Clear</span>
          <span><kbd className="font-mono bg-surface-700 px-1 rounded">I</kbd> Info</span>
        </div>
      </footer>
    </div>
  )
}

// ── Small helper components ───────────────────────────────────────────────────

function NavButton({ direction, onClick, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        absolute ${direction === 'left' ? 'left-4' : 'right-4'}
        top-1/2 -translate-y-1/2
        w-12 h-12 rounded-full bg-black/40 hover:bg-black/70
        text-white text-2xl flex items-center justify-center
        transition-all duration-150 border border-white/10
        disabled:opacity-0 disabled:pointer-events-none
        hover:scale-110 active:scale-95
        backdrop-blur-sm
      `}
      title={direction === 'left' ? 'Previous (←)' : 'Next (→)'}
    >
      {direction === 'left' ? '‹' : '›'}
    </button>
  )
}

function InfoRow({ label, value, mono = false, truncate = false }) {
  return (
    <div className="flex gap-2">
      <span className="text-surface-400 w-20 flex-shrink-0">{label}</span>
      <span className={`${mono ? 'font-mono' : ''} ${truncate ? 'truncate' : ''} text-white`}>
        {value}
      </span>
    </div>
  )
}

function formatBytes(bytes) {
  if (bytes < 1024)        return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
