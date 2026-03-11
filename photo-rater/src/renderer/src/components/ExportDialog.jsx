import { useState, useMemo } from 'react'
import { basename } from '../utils'

/**
 * ExportDialog — final step before organizing photos.
 * Shows a summary of what will be exported, lets user pick output folder
 * and choose between Move / Copy, then runs the export.
 */
export default function ExportDialog({ photos, ratings, onBack, onDone }) {
  const [outputFolder, setOutputFolder]   = useState('')
  const [mode,         setMode]           = useState('copy')  // 'copy' | 'move'
  const [running,      setRunning]        = useState(false)
  const [result,       setResult]         = useState(null)    // export result

  // ── Build a preview of the folder structure ─────────────────────────────
  const folderPreview = useMemo(() => {
    const tree = {}  // { 'N-star': { tag: [filenames] } }
    for (const [path, rating] of Object.entries(ratings)) {
      if (!rating.stars && (!rating.tags || rating.tags.length === 0)) continue
      const starLabel = rating.stars ? `${rating.stars}-star` : 'unrated'
      const tags = rating.tags?.length > 0 ? rating.tags : ['untagged']
      for (const tag of tags) {
        if (!tree[starLabel]) tree[starLabel] = {}
        if (!tree[starLabel][tag]) tree[starLabel][tag] = 0
        tree[starLabel][tag]++
      }
    }
    return tree
  }, [ratings])

  const ratedCount  = Object.values(ratings).filter(r => r.stars > 0 || r.tags?.length > 0).length
  const totalPhotos = photos.length

  async function pickOutputFolder() {
    const folder = await window.api.selectOutputFolder()
    if (folder) setOutputFolder(folder)
  }

  async function runExport() {
    if (!outputFolder) { alert('Please choose an output folder.'); return }
    setRunning(true)
    setResult(null)
    try {
      const res = await window.api.exportPhotos({ outputFolder, ratings, mode })
      setResult(res)
    } catch (err) {
      setResult({ error: err.message })
    }
    setRunning(false)
  }

  // ── Success screen ───────────────────────────────────────────────────────
  if (result && result.success > 0 && !result.error) {
    return (
      <div className="min-h-screen bg-surface-900 flex items-center justify-center p-6">
        <div className="w-full max-w-lg text-center space-y-6 animate-slide-up">
          <div className="text-6xl">🎉</div>
          <h1 className="text-2xl font-bold text-white">Export Complete!</h1>
          <div className="bg-surface-800 rounded-xl p-5 border border-surface-700 space-y-2 text-sm">
            <StatRow label="Files organized" value={result.success} color="text-green-400" />
            {result.skipped > 0 && <StatRow label="Skipped (unrated)" value={result.skipped} color="text-surface-400" />}
            {result.errors?.length > 0 && (
              <StatRow label="Errors" value={result.errors.length} color="text-red-400" />
            )}
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => window.api.openFolder(outputFolder)}
              className="flex-1 py-3 bg-surface-700 hover:bg-surface-600 text-white
                         rounded-xl text-sm transition-colors border border-surface-600"
            >
              Open Output Folder
            </button>
            <button
              onClick={onDone}
              className="flex-1 py-3 bg-amber-500 hover:bg-amber-400 text-black
                         font-bold rounded-xl text-sm transition-colors"
            >
              Start New Session
            </button>
          </div>
          {result.errors?.length > 0 && (
            <details className="text-left">
              <summary className="text-xs text-red-400 cursor-pointer">View errors</summary>
              <ul className="mt-2 space-y-1 text-xs text-surface-400 font-mono">
                {result.errors.map((e, i) => <li key={i}>{e}</li>)}
              </ul>
            </details>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface-900 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl space-y-7 animate-slide-up">

        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 rounded-lg text-surface-400 hover:text-white
                       hover:bg-surface-700 transition-colors"
            title="Back to rating"
          >
            ← Back
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white">Export & Organize</h1>
            <p className="text-sm text-surface-400">
              {ratedCount} rated out of {totalPhotos} total photos
            </p>
          </div>
        </div>

        {/* Folder structure preview */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-surface-300 uppercase tracking-wider">
            Output Folder Structure Preview
          </h2>
          <div className="bg-surface-800 rounded-xl p-4 border border-surface-700
                          font-mono text-xs max-h-56 overflow-y-auto">
            <div className="text-surface-300">
              <span className="text-amber-400">📁</span>{' '}
              <span className="text-white">{outputFolder || '[output folder]'}/</span>
            </div>
            {Object.entries(folderPreview)
              .sort((a, b) => b[0].localeCompare(a[0]))  // 5-star first
              .map(([starLabel, tagMap]) => (
                <div key={starLabel} className="ml-4 mt-1">
                  <div className="text-surface-300">
                    <span className="text-amber-400">📁</span>{' '}
                    <span className="text-white">{starLabel}/</span>
                  </div>
                  {Object.entries(tagMap).map(([tag, count]) => (
                    <div key={tag} className="ml-4 text-surface-400">
                      <span className="text-blue-400">📁</span>{' '}
                      {tag}/ <span className="text-surface-500">({count} photo{count !== 1 ? 's' : ''})</span>
                    </div>
                  ))}
                </div>
              ))
            }
            {Object.keys(folderPreview).length === 0 && (
              <p className="text-surface-500 italic mt-2">
                No rated photos yet — go back and rate some photos first.
              </p>
            )}
          </div>
        </section>

        {/* Output folder picker */}
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-surface-300 uppercase tracking-wider">
            Output Folder
          </h2>
          <div className="flex gap-2">
            <div className="flex-1 bg-surface-800 border border-surface-600 rounded-lg
                            px-4 py-2.5 text-sm font-mono text-white truncate flex items-center">
              {outputFolder || <span className="text-surface-500">No folder selected</span>}
            </div>
            <button
              onClick={pickOutputFolder}
              className="px-4 py-2.5 bg-surface-700 hover:bg-surface-600 text-white
                         rounded-lg text-sm transition-colors border border-surface-500"
            >
              Browse…
            </button>
          </div>
        </section>

        {/* Move vs Copy toggle */}
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-surface-300 uppercase tracking-wider">
            Method
          </h2>
          <div className="flex gap-3">
            {[
              { value: 'copy', label: 'Copy', icon: '📋', desc: 'Originals stay in place. Uses more disk space but nothing is lost.' },
              { value: 'move', label: 'Move', icon: '✂️', desc: 'Files are relocated. Saves disk space — originals will no longer be in the source folder.' }
            ].map(opt => (
              <button
                key={opt.value}
                onClick={() => setMode(opt.value)}
                className={`
                  flex-1 p-4 rounded-xl border text-left transition-all
                  ${mode === opt.value
                    ? 'bg-amber-500/10 border-amber-400 text-white'
                    : 'bg-surface-800 border-surface-600 text-surface-300 hover:border-surface-400'
                  }
                `}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span>{opt.icon}</span>
                  <span className="font-semibold text-sm">{opt.label}</span>
                  {mode === opt.value && <span className="ml-auto text-amber-400 text-xs">✓ Selected</span>}
                </div>
                <p className="text-xs text-surface-400 leading-relaxed">{opt.desc}</p>
              </button>
            ))}
          </div>
          {mode === 'move' && (
            <p className="text-xs text-amber-400 bg-amber-500/10 px-3 py-2 rounded-lg border border-amber-500/20">
              ⚠️ Move will permanently relocate files. Make sure your source folder is not your only backup.
            </p>
          )}
        </section>

        {/* Export button */}
        <button
          onClick={runExport}
          disabled={running || !outputFolder || ratedCount === 0}
          className="w-full py-4 bg-amber-500 hover:bg-amber-400 text-black font-bold
                     text-lg rounded-xl transition-all disabled:opacity-40
                     disabled:cursor-not-allowed active:scale-[0.99] shadow-lg
                     shadow-amber-500/20"
        >
          {running
            ? 'Organizing photos…'
            : `${mode === 'copy' ? 'Copy' : 'Move'} ${ratedCount} Photo${ratedCount !== 1 ? 's' : ''} →`
          }
        </button>

      </div>
    </div>
  )
}

function StatRow({ label, value, color }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-surface-300">{label}</span>
      <span className={`font-bold ${color}`}>{value}</span>
    </div>
  )
}
