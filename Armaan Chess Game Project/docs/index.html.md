# `templates/index.html` — Web Page

The single HTML page served by Flask. It doesn't contain any game logic
itself — its job is to load the right libraries in the right order, provide
the DOM elements `script.js` hooks into, and load `script.js` last.

## Head — external libraries (lines 6–17)

```html
<script src="https://cdnjs.cloudflare.com/ajax/libs/socket.io/4.7.2/socket.io.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/chess.js/0.10.3/chess.min.js"></script>
<script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@chrisoakman/chessboardjs@1.0.0/dist/chessboard-1.0.0.min.css">
<script src="https://cdn.jsdelivr.net/npm/@chrisoakman/chessboardjs@1.0.0/dist/chessboard-1.0.0.min.js"></script>
```

All four libraries are loaded from CDNs (no local `node_modules` /
bundler), which is why load order matters:

| Library | Provides | Depends on |
|---|---|---|
| Socket.IO | `io()` — the WebSocket client used to talk to Flask-SocketIO | — |
| chess.js 0.10.3 (UMD build) | `Chess()` — move legality, check/checkmate/stalemate detection | — |
| jQuery | DOM helpers | — |
| chessboard.js 1.0.0 | `Chessboard(...)` — the visual, draggable board | jQuery must load first |

`script.js` is loaded last (line 29) specifically so all four globals
(`io`, `Chess`, `$`, `Chessboard`) already exist when it runs.

## Inline styles (lines 19–22)

```css
#board { width: 400px; margin: 20px auto; }
button { display: block; margin: 10px auto; padding: 8px 16px; }
```

Just enough to center the board and the button; there's no separate CSS
file.

## Body (lines 24–30)

```html
<div id="board"></div>
<button id="aiToggle">Play vs AI</button>
<script src="{{ url_for('static', filename='script.js') }}"></script>
```

- `#board` — an empty container; chessboard.js renders the actual board
  markup into it at runtime (`Chessboard('board', {...})` in `script.js`).
- `#aiToggle` — clicking it reloads the page with `?vs_ai=true` in the URL
  (handled in `script.js`), which is how single-player mode is toggled.
- `{{ url_for('static', filename='script.js') }}` — a Flask/Jinja
  template tag that resolves to `/static/script.js` at render time, so the
  URL stays correct regardless of how the app is deployed.

## What's *not* here

Player info (`White: Player 1 / Black: Player 2` etc.) and the status line
("Check!", "Checkmate!", whose turn it is) aren't in this file — both
`<div>`s are created dynamically in `static/script.js` and inserted into
the page at runtime (see `docs/script.js.md`).
