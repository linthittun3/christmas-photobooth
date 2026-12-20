# Christmas Together — A Little Photobooth for Two

A cozy, romantic Christmas photobooth built with Next.js (App Router), React, TypeScript, Tailwind CSS, Framer Motion, the HTML5 camera API and the Canvas API.

Everything happens in the browser: photos are captured from your camera, framed and filtered on `<canvas>`, and kept only for the current browser session. Nothing is uploaded or stored on a server.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (or whichever port `next dev` prints) in a modern browser and allow camera access when prompted.

> Camera access requires a secure context: `http://localhost` works out of the box; when testing on a phone on your local network, serve the app over HTTPS or use a tunnel.

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | Run TypeScript with `--noEmit` |

## What's inside

- **Landing page** — the hero, a little gift box with a hidden note, and a peek at what the booth can do.
- **The photobooth**
  - Two modes: a single polaroid or a classic four-photo strip.
  - Live camera preview with mirroring, camera switching (when your device has more than one camera), a 3-2-1 countdown, flash and heart bursts.
  - Retake one shot, retake the whole strip, or take another.
  - Five frames: **Classic Christmas**, **Snowy Romance**, **Merry & Bright**, **Vintage Christmas**, **Sweet Couple**.
  - Five filters: **Warm Vintage**, **Soft Glow**, **Snowy**, **Retro Film**, **Natural**.
  - A customizable caption (up to 48 characters) and the print date, both rendered live on the preview.
- **High-resolution prints** — strips export as `1600 × 4700` PNGs, single photos as `1400 × 1600` PNGs.
- **Our gallery** — every strip and every individual polaroid from the session, with preview, delete (with confirmation) and PNG download. The gallery lives in memory only and clears on refresh.
- **Little extras** — gently falling snow, an optional original music-box waltz (off by default), the secret note, and a responsive layout from small phones up to desktop.

## Deployment (GitHub Pages)

The app is exported as a static site (`output: "export"` in `next.config.ts`) and deployed to GitHub Pages by the workflow in `.github/workflows/deploy.yml`.

- **Live site:** https://linthittun3.github.io/christmas-photobooth/
- **Repository:** https://github.com/linthittun3/christmas-photobooth

Every push to `main` (or a manual run of the **Deploy to GitHub Pages** workflow) builds the site and publishes it. Production builds are served from the `/christmas-photobooth/` sub-path via `basePath`; `npm run dev` still runs at the root.

One-time setup: the workflow asks GitHub to enable Pages automatically. If that step is ever rejected, open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**, then re-run the workflow.

## Privacy & camera lifecycle

- No server uploads, no database, no `localStorage` — photos exist only in React state for the current tab.
- The camera stream starts when you enter the booth (and when you retake) and is always stopped when you leave the booth, finish, or unmount.
- Camera permission denial, missing cameras and other camera errors are explained in plain language with a **Try again** button.

## Project structure

```
app/                 App Router layout, page, global styles and favicon
components/          UI: HomeView, StudioView, CameraStage, GalleryView, Lightbox, modals, …
hooks/               useCamera, useChristmasMusic, useLockBodyScroll, useEscapeKey
lib/
  canvas/render.ts   Frame layouts and high-resolution strip / polaroid renderer
  canvas/filters.ts  Pixel filters and filter overlays
  canvas/draw.ts     Canvas drawing helpers (text, ornaments, snowflakes, …)
  capture.ts         Camera frame capture to mirrored JPEG data URLs
  download.ts        PNG export helpers
  frames.ts          Frame catalogue
  filters.ts         Filter catalogue
  types.ts           Shared types and constants
```

## Tech notes

- Built with Next.js 16, React 19, Tailwind CSS v4 and Framer Motion.
- Fonts (Cormorant Garamond, Manrope, Parisienne) are loaded through `next/font/google` and reused inside canvas renders so prints match the UI.
- The music is synthesized live with the Web Audio API — there are no audio files to download.
