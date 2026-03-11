# Photo Rater

A fast, keyboard-driven desktop app for rating and organizing large photo libraries.

## Features

- **One photo at a time** — distraction-free focus mode
- **Star ratings** (1–5) via keyboard number keys
- **Custom category tags** (Portfolio, Family, Archive, etc.)
- **RAW support** — CR2, NEF, ARW, DNG and more via `sharp`
- **HEIC & JPG/PNG** support
- **Session auto-save** — resume where you left off
- **Export & Organize** — move or copy photos into structured subfolders

## Output folder structure

After rating, photos are organized like this:

```
output/
  5-star/
    Portfolio/
      DSC_0001.jpg
    Family/
      IMG_4523.heic
  3-star/
    Archive/
      DSC_0045.cr2
```

## Keyboard shortcuts

| Key | Action |
|-----|--------|
| `→` or `Space` | Next photo |
| `←` | Previous photo |
| `1` – `5` | Set star rating |
| `0` | Clear star rating |
| `I` | Toggle photo info overlay |

## Setup & Installation

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or newer)
- Git

### Run in development mode

```bash
cd photo-rater
npm install
npm run dev
```

### Build an installable Windows app

```bash
npm run package
```

The installer will be created in the `dist/` folder.

## Tech Stack

- **Electron** — desktop shell
- **React + Vite** — UI framework & build tool
- **Tailwind CSS** — styling
- **sharp** — RAW/HEIC image decoding
