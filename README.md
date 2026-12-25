# BuildLego

A playful, fully interactive LEGO-inspired 3D building platform built with React, Three.js, Vite, and Express.

## What's inside

- **Blocks** – searchable sample brick library (category, shape, colour filters) beside a 3D editor with add, select, drag/snap, numeric move, rotate, delete, grid snapping, camera views, orbit/pan/zoom, undo/redo, and save/load.
- **Tutorials** – interactive step-by-step building with ghost placement and a checklist of required pieces, plus three motion-graphics video tutorials.
- **Sets** – three sample sets with a digital instruction booklet beside the 3D workspace, step navigation, and required-piece buttons for manual recreation.
- **Minifigure Creator** – customise head, expression, hair/hat, torso, legs, and accessories with a live 3D preview. Portraits are uploaded with explicit permission, cropped locally in the browser, previewed, approved, and can be deleted or revoked at any time.
- **Minifigure Gallery** – one private gallery with 3D previews, search, sort, rename, edit, duplicate, delete, and "place into build".
- **My Builds** – save, search, rename, reopen, duplicate, and delete creations.

## Run locally

```bash
npm install
npm run dev       # Vite dev server
npm run build     # TypeScript check + production build
npm start         # Express server on http://0.0.0.0:3000 (PORT env respected)
npm test          # server smoke check (requires a prior build)
```

## Privacy and sample assets

Builds, minifigures, and portrait images stay in this browser (local storage / IndexedDB). Portraits are processed locally on a canvas and never uploaded to the server. The Express server only serves the built app and a read-only `/api/health` and `/api/meta`.

All brick shapes, sets, and minifigure parts are original **sample pieces** and are not official LEGO products or licensed LEGO models. The interface labels them as samples accordingly.
