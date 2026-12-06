# Chess Trainer

A mobile-friendly chess trainer built for the browser. It uses `chess.js` for legal move
validation and loads Stockfish in the browser for engine play and hints.

## Features

- Play as White or Black
- Analyze both sides by moving either color yourself
- Persistent Stockfish evaluation bar and live best-move suggestion
- Difficulty presets from beginner to master
- Strong hint button for training positions
- Touch-friendly board for iPhone and desktop browsers
- Offline-capable static hosting with a service worker

## Run locally

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Publish

This project is static and works well with GitHub Pages.
