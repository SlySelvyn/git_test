import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron'
import { join, extname, basename, dirname } from 'path'
import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, copyFileSync, renameSync } from 'fs'
import { is } from '@electron-toolkit/utils'

// ─── Supported image extensions ────────────────────────────────────────────
const SUPPORTED_EXTENSIONS = new Set([
  '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.tiff', '.tif',
  // RAW formats
  '.cr2', '.cr3', '.nef', '.nrw', '.arw', '.srf', '.sr2',
  '.dng', '.orf', '.ptx', '.pef', '.rw2', '.raf', '.raw',
  '.rwl', '.srw', '.x3f', '.3fr', '.mef', '.mos',
  // HEIC/HEIF
  '.heic', '.heif'
])

// ─── Session file path ──────────────────────────────────────────────────────
function getSessionPath() {
  const userDataPath = app.getPath('userData')
  return join(userDataPath, 'session.json')
}

// ─── Resolve sharp safely (handles asar packaging) ──────────────────────────
let sharp
async function getSharp() {
  if (sharp) return sharp
  try {
    sharp = (await import('sharp')).default
  } catch {
    sharp = null
  }
  return sharp
}

// ─── Convert any image to a JPEG data URL the renderer can display ──────────
async function imageToDataURL(filePath) {
  const ext = extname(filePath).toLowerCase()
  const s = await getSharp()

  if (!s) {
    // If sharp isn't available, serve JPG/PNG directly as base64
    if (['.jpg', '.jpeg', '.png', '.webp', '.bmp', '.gif'].includes(ext)) {
      const buf = readFileSync(filePath)
      const mime = ext === '.png' ? 'image/png' : 'image/jpeg'
      return `data:${mime};base64,${buf.toString('base64')}`
    }
    return null // Cannot decode without sharp
  }

  try {
    // sharp can handle most RAW, HEIC, and common formats
    const jpegBuf = await s(filePath)
      .rotate()         // auto-rotate based on EXIF
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer()
    return `data:image/jpeg;base64,${jpegBuf.toString('base64')}`
  } catch (err) {
    console.warn(`Could not decode ${filePath}:`, err.message)
    return null
  }
}

// ─── Scan folders recursively for supported images ───────────────────────────
function scanFolder(folderPath) {
  const results = []
  try {
    const entries = readdirSync(folderPath, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = join(folderPath, entry.name)
      if (entry.isDirectory()) {
        results.push(...scanFolder(fullPath))
      } else if (entry.isFile()) {
        const ext = extname(entry.name).toLowerCase()
        if (SUPPORTED_EXTENSIONS.has(ext)) {
          results.push(fullPath)
        }
      }
    }
  } catch {
    // Skip folders we cannot read
  }
  return results
}

// ─── Create main window ──────────────────────────────────────────────────────
function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#0f0f0f',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    },
    show: false
  })

  win.once('ready-to-show', () => win.show())
  win.setMenuBarVisibility(false)

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// ─── IPC Handlers ────────────────────────────────────────────────────────────

// Open folder picker dialog, return selected paths
ipcMain.handle('select-folders', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ['openDirectory', 'multiSelections'],
    title: 'Select Photo Folder(s)'
  })
  return canceled ? [] : filePaths
})

// Select output folder for export
ipcMain.handle('select-output-folder', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ['openDirectory', 'createDirectory'],
    title: 'Select Output Folder'
  })
  return canceled ? null : filePaths[0]
})

// Scan selected folders and return a flat list of image file paths
ipcMain.handle('scan-folders', async (_event, folderPaths) => {
  const all = []
  for (const fp of folderPaths) {
    if (existsSync(fp)) all.push(...scanFolder(fp))
  }
  return all
})

// Load a single image as a JPEG data URL
ipcMain.handle('load-image', async (_event, filePath) => {
  try {
    if (!existsSync(filePath)) return { ok: false, error: 'File not found' }
    const dataURL = await imageToDataURL(filePath)
    if (!dataURL) return { ok: false, error: 'Unsupported format or decode error' }
    return { ok: true, dataURL }
  } catch (err) {
    return { ok: false, error: err.message }
  }
})

// Load image metadata (filename, size, dimensions)
ipcMain.handle('get-image-info', async (_event, filePath) => {
  try {
    const stat = statSync(filePath)
    const s = await getSharp()
    let width = null, height = null
    if (s) {
      try {
        const meta = await s(filePath).metadata()
        width = meta.width
        height = meta.height
      } catch { /* ignore */ }
    }
    return {
      ok: true,
      filename: basename(filePath),
      folder: dirname(filePath),
      sizeBytes: stat.size,
      width,
      height,
      ext: extname(filePath).toUpperCase().replace('.', '')
    }
  } catch (err) {
    return { ok: false, error: err.message }
  }
})

// Save the current rating session to disk
ipcMain.handle('save-session', async (_event, sessionData) => {
  try {
    writeFileSync(getSessionPath(), JSON.stringify(sessionData, null, 2), 'utf-8')
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message }
  }
})

// Load a previously saved session
ipcMain.handle('load-session', async () => {
  try {
    const path = getSessionPath()
    if (!existsSync(path)) return { ok: true, session: null }
    const data = JSON.parse(readFileSync(path, 'utf-8'))
    return { ok: true, session: data }
  } catch (err) {
    return { ok: false, error: err.message }
  }
})

// Clear saved session
ipcMain.handle('clear-session', async () => {
  try {
    const path = getSessionPath()
    if (existsSync(path)) writeFileSync(path, '{}', 'utf-8')
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message }
  }
})

// Export rated photos — move or copy into organized subfolders
ipcMain.handle('export-photos', async (_event, { outputFolder, ratings, mode }) => {
  // ratings: { [filePath]: { stars: number, tags: string[] } }
  // mode: 'copy' | 'move'
  const results = { success: 0, skipped: 0, errors: [] }

  for (const [srcPath, rating] of Object.entries(ratings)) {
    if (!rating.stars && (!rating.tags || rating.tags.length === 0)) {
      results.skipped++
      continue
    }
    if (!existsSync(srcPath)) {
      results.errors.push(`Not found: ${srcPath}`)
      continue
    }

    try {
      const filename = basename(srcPath)
      const starLabel = rating.stars ? `${rating.stars}-star` : 'unrated'
      const tags = rating.tags && rating.tags.length > 0 ? rating.tags : ['untagged']

      for (const tag of tags) {
        const destDir = join(outputFolder, starLabel, tag)
        mkdirSync(destDir, { recursive: true })
        const destPath = join(destDir, filename)

        if (mode === 'copy') {
          copyFileSync(srcPath, destPath)
        } else {
          // Move: copy first, then remove source (safer cross-device)
          copyFileSync(srcPath, destPath)
        }
      }

      // For 'move', delete the source after all copies succeed
      if (mode === 'move') {
        renameSync(srcPath, srcPath + '.moved_by_photorater')
        // Actually delete
        const { unlinkSync } = await import('fs')
        unlinkSync(srcPath + '.moved_by_photorater')
      }

      results.success++
    } catch (err) {
      results.errors.push(`${basename(srcPath)}: ${err.message}`)
    }
  }

  return results
})

// Open the output folder in Windows Explorer / Finder
ipcMain.handle('open-folder', async (_event, folderPath) => {
  shell.openPath(folderPath)
})
