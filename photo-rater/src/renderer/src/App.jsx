import { useState, useEffect, useCallback } from 'react'
import SetupScreen  from './components/SetupScreen'
import PhotoViewer  from './components/PhotoViewer'
import ExportDialog from './components/ExportDialog'

/**
 * App — top-level state manager.
 *
 * Screens:
 *   'setup'   → folder picker + tag definition
 *   'rating'  → main photo-rating view
 *   'export'  → export/organize photos
 */
export default function App() {
  const [screen,   setScreen]   = useState('setup')
  const [photos,   setPhotos]   = useState([])       // string[] — file paths
  const [index,    setIndex]    = useState(0)         // current photo index
  const [ratings,  setRatings]  = useState({})        // { [path]: { stars, tags } }
  const [tags,     setTags]     = useState([])        // string[] — available tag names
  const [folders,  setFolders]  = useState([])        // string[] — source folders

  // ── Load saved session on startup ──────────────────────────────────────────
  useEffect(() => {
    async function tryResumeSession() {
      const { ok, session } = await window.api.loadSession()
      if (!ok || !session || !session.photos || session.photos.length === 0) return

      const resume = window.confirm(
        `Resume previous session?\n${session.photos.length} photos · ${Object.keys(session.ratings || {}).length} rated`
      )
      if (!resume) return

      setFolders(session.folders || [])
      setPhotos(session.photos)
      setRatings(session.ratings || {})
      setTags(session.tags || [])
      setIndex(session.currentIndex || 0)
      setScreen('rating')
    }
    tryResumeSession()
  }, [])

  // ── Auto-save session whenever key state changes ───────────────────────────
  useEffect(() => {
    if (photos.length === 0) return
    window.api.saveSession({ folders, photos, ratings, tags, currentIndex: index })
  }, [photos, ratings, index, tags, folders])

  // ── Rate current photo (stars + tags) ─────────────────────────────────────
  const ratePhoto = useCallback((path, stars, newTags) => {
    setRatings(prev => ({
      ...prev,
      [path]: { stars: stars ?? prev[path]?.stars ?? 0, tags: newTags ?? prev[path]?.tags ?? [] }
    }))
  }, [])

  const setStars = useCallback((path, stars) => {
    setRatings(prev => ({
      ...prev,
      [path]: { stars, tags: prev[path]?.tags ?? [] }
    }))
  }, [])

  const toggleTag = useCallback((path, tag) => {
    setRatings(prev => {
      const current = prev[path] ?? { stars: 0, tags: [] }
      const has = current.tags.includes(tag)
      return {
        ...prev,
        [path]: {
          ...current,
          tags: has ? current.tags.filter(t => t !== tag) : [...current.tags, tag]
        }
      }
    })
  }, [])

  // ── Navigation ─────────────────────────────────────────────────────────────
  const goNext  = useCallback(() => setIndex(i => Math.min(i + 1, photos.length - 1)), [photos.length])
  const goPrev  = useCallback(() => setIndex(i => Math.max(i - 1, 0)), [])
  const goTo    = useCallback((i)  => setIndex(i), [])

  // ── Start session (from SetupScreen) ──────────────────────────────────────
  const startSession = useCallback(async ({ selectedFolders, selectedTags }) => {
    const scanned = await window.api.scanFolders(selectedFolders)
    if (scanned.length === 0) {
      alert('No supported image files found in the selected folder(s).')
      return
    }
    setFolders(selectedFolders)
    setPhotos(scanned)
    setTags(selectedTags)
    setRatings({})
    setIndex(0)
    setScreen('rating')
  }, [])

  const handleNewSession = useCallback(async () => {
    await window.api.clearSession()
    setPhotos([])
    setRatings({})
    setIndex(0)
    setTags([])
    setFolders([])
    setScreen('setup')
  }, [])

  // ── Render ─────────────────────────────────────────────────────────────────
  if (screen === 'setup') {
    return <SetupScreen onStart={startSession} />
  }

  if (screen === 'export') {
    return (
      <ExportDialog
        photos={photos}
        ratings={ratings}
        onBack={() => setScreen('rating')}
        onDone={handleNewSession}
      />
    )
  }

  return (
    <PhotoViewer
      photos={photos}
      index={index}
      ratings={ratings}
      tags={tags}
      onNext={goNext}
      onPrev={goPrev}
      onGoTo={goTo}
      onSetStars={setStars}
      onToggleTag={toggleTag}
      onExport={() => setScreen('export')}
      onNewSession={handleNewSession}
    />
  )
}
