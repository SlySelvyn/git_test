/**
 * Utility functions for the renderer process.
 * (The renderer is sandboxed — no Node.js path module available.)
 */

/** Extract the filename from a full file path (cross-platform). */
export function basename(filePath) {
  if (!filePath) return ''
  return filePath.replace(/^.*[\\/]/, '')
}

/** Format a byte count into a human-readable string. */
export function formatBytes(bytes) {
  if (bytes < 1024)         return `${bytes} B`
  if (bytes < 1024 * 1024)  return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
