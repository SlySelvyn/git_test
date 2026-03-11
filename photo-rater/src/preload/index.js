/**
 * Preload script — runs in a sandboxed context between the main Electron
 * process and the renderer (React app). Exposes only the specific IPC
 * channels the UI needs, keeping the renderer sandboxed from Node.js.
 */
import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('api', {
  // Folder / file selection
  selectFolders:      ()             => ipcRenderer.invoke('select-folders'),
  selectOutputFolder: ()             => ipcRenderer.invoke('select-output-folder'),
  scanFolders:        (paths)        => ipcRenderer.invoke('scan-folders', paths),

  // Image loading
  loadImage:          (filePath)     => ipcRenderer.invoke('load-image', filePath),
  getImageInfo:       (filePath)     => ipcRenderer.invoke('get-image-info', filePath),

  // Session persistence
  saveSession:        (data)         => ipcRenderer.invoke('save-session', data),
  loadSession:        ()             => ipcRenderer.invoke('load-session'),
  clearSession:       ()             => ipcRenderer.invoke('clear-session'),

  // Export
  exportPhotos:       (opts)         => ipcRenderer.invoke('export-photos', opts),
  openFolder:         (folderPath)   => ipcRenderer.invoke('open-folder', folderPath)
})
