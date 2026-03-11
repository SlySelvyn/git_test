import { useState } from 'react'

/**
 * SetupScreen — first thing the user sees.
 * Lets them pick photo folders and define their tag categories.
 */
export default function SetupScreen({ onStart }) {
  const [folders,    setFolders]    = useState([])
  const [tagInput,   setTagInput]   = useState('')
  const [tags,       setTags]       = useState(['Portfolio', 'Family', 'Archive', 'Delete'])
  const [isLoading,  setIsLoading]  = useState(false)

  async function pickFolders() {
    const selected = await window.api.selectFolders()
    if (selected.length > 0) {
      setFolders(prev => {
        const combined = [...prev, ...selected]
        return [...new Set(combined)] // deduplicate
      })
    }
  }

  function removeFolder(path) {
    setFolders(prev => prev.filter(f => f !== path))
  }

  function addTag(e) {
    e.preventDefault()
    const name = tagInput.trim()
    if (!name || tags.includes(name)) return
    setTags(prev => [...prev, name])
    setTagInput('')
  }

  function removeTag(tag) {
    setTags(prev => prev.filter(t => t !== tag))
  }

  async function handleStart() {
    if (folders.length === 0) { alert('Please add at least one photo folder.'); return }
    if (tags.length   === 0) { alert('Please add at least one category tag.'); return }
    setIsLoading(true)
    await onStart({ selectedFolders: folders, selectedTags: tags })
    setIsLoading(false)
  }

  return (
    <div className="min-h-screen bg-surface-900 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl space-y-8 animate-slide-up">

        {/* Header */}
        <div className="text-center space-y-2">
          <div className="text-5xl mb-4">📷</div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Photo Rater</h1>
          <p className="text-surface-300 text-sm">
            Rate and organize your photos quickly using keyboard &amp; mouse
          </p>
        </div>

        {/* Folders Section */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-surface-300 uppercase tracking-wider">Photo Folders</h2>
            <button
              onClick={pickFolders}
              className="flex items-center gap-2 px-4 py-2 bg-surface-700 hover:bg-surface-600
                         rounded-lg text-sm text-white transition-colors border border-surface-500
                         hover:border-surface-400"
            >
              <span>＋</span> Add Folder
            </button>
          </div>

          {folders.length === 0 ? (
            <button
              onClick={pickFolders}
              className="w-full h-28 border-2 border-dashed border-surface-500 hover:border-accent
                         rounded-xl flex flex-col items-center justify-center gap-2
                         text-surface-300 hover:text-accent transition-colors cursor-pointer"
            >
              <span className="text-3xl">🗂️</span>
              <span className="text-sm">Click to select your photo folder(s)</span>
            </button>
          ) : (
            <div className="space-y-2">
              {folders.map(f => (
                <div key={f}
                  className="flex items-center justify-between bg-surface-800 rounded-lg
                             px-4 py-3 border border-surface-600 group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-lg flex-shrink-0">📁</span>
                    <span className="text-sm text-white truncate font-mono">{f}</span>
                  </div>
                  <button
                    onClick={() => removeFolder(f)}
                    className="text-surface-400 hover:text-red-400 transition-colors
                               opacity-0 group-hover:opacity-100 flex-shrink-0 ml-3 text-lg"
                    title="Remove folder"
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                onClick={pickFolders}
                className="w-full py-2 text-sm text-surface-300 hover:text-white
                           border border-dashed border-surface-600 hover:border-surface-400
                           rounded-lg transition-colors"
              >
                + Add another folder
              </button>
            </div>
          )}
        </section>

        {/* Tags Section */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-surface-300 uppercase tracking-wider">
            Category Tags
            <span className="ml-2 text-xs font-normal text-surface-400 normal-case">
              — assign these to photos during rating
            </span>
          </h2>

          <div className="flex flex-wrap gap-2">
            {tags.map(tag => (
              <span key={tag}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-700
                           border border-surface-500 rounded-full text-sm text-white group"
              >
                {tag}
                <button
                  onClick={() => removeTag(tag)}
                  className="text-surface-400 hover:text-red-400 transition-colors
                             opacity-0 group-hover:opacity-100 text-base leading-none"
                  title={`Remove "${tag}"`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <form onSubmit={addTag} className="flex gap-2">
            <input
              type="text"
              value={tagInput}
              onChange={e => setTagInput(e.target.value)}
              placeholder="Add a new tag name…"
              className="flex-1 bg-surface-800 border border-surface-600 rounded-lg
                         px-4 py-2.5 text-sm text-white placeholder-surface-400
                         focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30"
            />
            <button
              type="submit"
              disabled={!tagInput.trim()}
              className="px-4 py-2.5 bg-surface-700 hover:bg-surface-600 text-white
                         rounded-lg text-sm transition-colors border border-surface-500
                         disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Add
            </button>
          </form>
        </section>

        {/* Keyboard shortcuts quick reference */}
        <section className="bg-surface-800 rounded-xl p-4 border border-surface-700">
          <h3 className="text-xs font-semibold text-surface-300 uppercase tracking-wider mb-3">
            Keyboard Shortcuts
          </h3>
          <div className="grid grid-cols-2 gap-x-8 gap-y-1.5 text-xs text-surface-300">
            {[
              ['→ / Space', 'Next photo'],
              ['←', 'Previous photo'],
              ['1 – 5', 'Set star rating'],
              ['0', 'Clear rating'],
            ].map(([key, desc]) => (
              <div key={key} className="flex items-center gap-2">
                <kbd className="px-2 py-0.5 bg-surface-700 border border-surface-500 rounded text-white font-mono">{key}</kbd>
                <span>{desc}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Start Button */}
        <button
          onClick={handleStart}
          disabled={isLoading || folders.length === 0}
          className="w-full py-4 bg-accent hover:bg-accent-hover text-black font-bold
                     text-lg rounded-xl transition-all duration-150 shadow-lg
                     shadow-accent/20 disabled:opacity-40 disabled:cursor-not-allowed
                     active:scale-[0.99]"
        >
          {isLoading ? 'Scanning photos…' : 'Start Rating →'}
        </button>

      </div>
    </div>
  )
}
