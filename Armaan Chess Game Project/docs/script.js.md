# `static/script.js` — Frontend Game Logic

Everything that happens in the browser: drawing the board, validating moves
locally with chess.js, talking to the server over Socket.IO, and updating
the status text. Wrapped in a single `DOMContentLoaded` listener so it only
runs once the page's DOM (and the CDN scripts loaded before it) are ready.

## Setup (lines 1–19)

```javascript
const game = new Chess();
const socket = io();

const urlParams = new URLSearchParams(window.location.search);
let vsAI = urlParams.get("vs_ai") === "true";

const board = Chessboard('board', {
    position: 'start',
    draggable: true,
    onDrop: handleMove,
    pieceTheme: 'https://chessboardjs.com/img/chesspieces/wikipedia/{piece}.png'
});

let gameId = "game_" + Math.random().toString(36).substring(2, 11);
```

- `game` — chess.js instance; the client-side source of truth for legality,
  turn, check/checkmate/stalemate.
- `socket` — connects to whatever Flask-SocketIO server the page was served
  from.
- `vsAI` — read from the `?vs_ai=true` query string, decides which mode this
  tab is in (see `handleMove` and `app.py`'s `handle_move`).
- `board` — the visual chessboard.js widget; `onDrop: handleMove` wires drag
  events to the function below.
- `gameId` — a random per-page-load ID. **Important:** every tab generates
  its own ID, so two-player mode only actually syncs if both tabs share the
  same `game_id` (this isn't handled automatically — see the "Known
  limitations" note).

## Dynamically-added UI (lines 21–32)

```javascript
const statusDiv = document.createElement("div");
// ...styled and appended after the board...
document.body.appendChild(statusDiv);

const playerInfoDiv = document.createElement("div");
playerInfoDiv.innerHTML = vsAI
    ? "White: Player<br>Black: AI"
    : "White: Player 1<br>Black: Player 2";
document.body.insertBefore(playerInfoDiv, document.getElementById("board"));
```

Neither of these elements exists in `index.html` — both are created and
styled in JS, then inserted into the page:

- `statusDiv` is appended at the end of `<body>` (styling makes it *look*
  like it sits under the board).
- `playerInfoDiv` is inserted **before** `#board`, so it appears above the
  board. Its text depends on `vsAI`, computed once at load time — it never
  updates after that.

## `updateStatus()` (lines 34–50)

```javascript
function updateStatus() {
    if (game.in_checkmate()) { ... }
    else if (game.in_stalemate()) { ... }
    else if (game.in_check()) { ... }
    else { ... "'s turn" }
    statusDiv.textContent = status;
}
```

Reads state straight off the chess.js `game` object and writes a
human-readable sentence into `statusDiv`. Called after every local move and
every remote move received.

## `handleMove(source, target)` (lines 52–68)

The `onDrop` callback — fires whenever the user drops a dragged piece.

```javascript
function handleMove(source, target) {
    const move = game.move({ from: source, to: target, promotion: 'q' });
    if (move === null) return 'snapback';

    socket.emit('move', {
        game_id: gameId,
        move: source + target,
        vs_ai: vsAI
    });

    updateStatus();
}
```

1. Ask chess.js to apply the move. `promotion: 'q'` means pawn promotions
   are *always* auto-queened — there's no UI to pick another piece.
2. If chess.js rejects it (`move === null`), returning `'snapback'` tells
   chessboard.js to animate the piece back to its origin square; nothing is
   sent to the server.
3. On success, emit a `'move'` event to the server with the move encoded as
   a 4-character UCI string (`source + target`, e.g. `"e2e4"`) — this is
   what `app.py`'s `handle_move` parses with `chess.Move.from_uci`.
4. Refresh the status line to reflect the move just made.

Note the client applies the move to its own `game` optimistically, before
the server has confirmed it's legal. The server independently validates
(`docs/app.py.md`); if it disagrees, the client is never told — the local
board can silently drift out of sync with the server's.

## `aiToggle` button (lines 70–72)

```javascript
document.getElementById('aiToggle').addEventListener('click', function () {
    window.location.href = "?vs_ai=true";
});
```

Simply reloads the page with `?vs_ai=true` set — mode switching is done by
a full page reload, not a client-side state change.

## Receiving moves from the server (lines 74–81)

```javascript
socket.on('move', function (data) {
    game.move({
        from: data.move.substring(0, 2),
        to: data.move.substring(2, 4)
    });
    board.position(game.fen());
    updateStatus();
});
```

Fires for moves the server broadcasts — either the other player's move
(two-player mode) or Stockfish's reply (`vs_ai` mode). Decodes the 4-char
UCI string back into `from`/`to`, applies it to the local `game`, then
`board.position(game.fen())` redraws the visual board from chess.js's FEN
string (this is the only place the *displayed* board is explicitly
resynced — `handleMove`'s own move relies on chessboard.js's built-in drag
animation instead).

## Initial call (line 83)

```javascript
updateStatus();
```

Sets the status text once at load, before any move has been made.

## Known limitations worth knowing about

- **`gameId` isn't shared between tabs.** For two-player mode to actually
  work, both browsers need the same `game_id` — right now each tab
  generates its own random one, so out of the box two tabs never see each
  other's moves. Sharing it via a URL parameter (like `vs_ai`) is the
  natural fix.
- **No error handling for server-rejected moves.** If the server's
  legality check disagrees with the client's, the client has no way of
  knowing.
- **Promotion is hard-coded to queen.**
