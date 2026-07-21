# Chess Game Project — Teaching Guide

A step-by-step guide to explain, build, and teach this web-based chess game to students.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [How It Works (Architecture)](#how-it-works-architecture)
3. [File-by-File Explanation](#file-by-file-explanation)
4. [Step-by-Step Lessons for Students](#step-by-step-lessons-for-students)
5. [Key Concepts](#key-concepts)
6. [Common Mistakes & Fixes](#common-mistakes--fixes)
7. [Homework Checklist](#homework-checklist)
8. [Demo Script for Teachers](#demo-script-for-teachers)

---

## Project Overview

This is a **web-based chess game** with two modes:

- **Player vs Player** — two people play in different browser tabs/windows
- **Player vs AI** — the student plays White; Stockfish plays Black

### Technologies Used

| Layer | Technology | Purpose |
|-------|------------|---------|
| **UI** | chessboard.js | Displays the board and handles drag-and-drop |
| **Client logic** | chess.js | Validates moves, tracks check/checkmate |
| **Communication** | Socket.IO | Sends moves between players in real time |
| **Server** | Flask + python-chess | Stores game state and validates moves |
| **AI** | Stockfish | Computes the best reply move |

### Project Structure

```
chess Game/
├── app.py                 # Flask server + Socket.IO + AI logic
├── templates/
│   └── index.html         # Web page (loads libraries + board)
├── static/
│   └── script.js          # Frontend game logic
└── stockfish/             # Stockfish chess engine executable
```

---

## How It Works (Architecture)

```
Browser (chessboard.js)
    ↓ user drags a piece
script.js (chess.js validates move)
    ↓ Socket.IO sends 'move' event
app.py (python-chess validates on server)
    ↓ if vs AI: Stockfish calculates reply
    ↓ Socket.IO broadcasts move back
script.js updates board
```

### Data Flow — Two-Player Mode

1. Player 1 drags a piece on the board.
2. `chess.js` checks if the move is legal.
3. If legal, `script.js` sends the move to the server via Socket.IO.
4. The server validates with `python-chess` and broadcasts to other players.
5. Player 2's browser receives the move and updates the board.

### Data Flow — Vs AI Mode

1. Player (White) makes a move.
2. Server validates and applies the move.
3. Stockfish calculates the best reply (Black).
4. Server sends the AI move back to the player's browser.
5. Board updates with Black's move.

---

## File-by-File Explanation

### 1. `templates/index.html` — The Web Page

**What it does:**

- Loads external libraries from CDNs: Socket.IO, chess.js, jQuery, chessboard.js
- Provides a `<div id="board">` where the chessboard is drawn
- Includes a **"Play vs AI"** button
- Loads your custom `script.js` last (after all libraries)

**Key lines:**

```html
<div id="board"></div>
<button id="aiToggle">Play vs AI</button>
<script src="{{ url_for('static', filename='script.js') }}"></script>
```

**Teaching point:** HTML is the skeleton; JavaScript brings it to life.

---

### 2. `static/script.js` — Frontend Game Logic

#### Setup (lines 1–15)

```javascript
const game = new Chess();        // chess.js game state
const socket = io();             // connect to Flask Socket.IO server

const board = Chessboard('board', {
    position: 'start',
    draggable: true,
    onDrop: handleMove,          // called when a piece is dropped
});
```

- `new Chess()` — creates the game state (turn, pieces, check, etc.)
- `io()` — connects to the Flask server
- `Chessboard(...)` — draws the board; `onDrop` runs when a piece is dropped

#### Game Mode (URL parameter)

```javascript
const urlParams = new URLSearchParams(window.location.search);
let vsAI = urlParams.get("vs_ai") === "true";
```

- `?vs_ai=true` in the URL → play vs AI
- No query param → two-player mode

#### When a Player Moves (`handleMove`)

```javascript
function handleMove(source, target) {
    const move = game.move({
        from: source,
        to: target,
        promotion: 'q'   // always promote to queen
    });

    if (move === null) return 'snapback';   // illegal move

    socket.emit('move', {
        game_id: gameId,
        move: source + target,   // e.g. "e2e4"
        vs_ai: vsAI
    });

    updateStatus();
}
```

**Steps:**

1. User drags a piece from `source` to `target` (e.g. `"e2"` → `"e4"`)
2. `game.move()` checks if it's legal; if not, returns `null` → piece snaps back
3. On success, sends move to server via `socket.emit('move', ...)`
4. `updateStatus()` updates the display ("White's turn", "Check!", etc.)

#### Receiving Moves from Server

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

When the server (or another player / AI) moves, this updates chess.js and redraws the board.

#### Status Display (`updateStatus`)

Shows:

- Checkmate (who won)
- Stalemate (draw)
- Check
- Whose turn it is

---

### 3. `app.py` — Backend Server

#### Imports and Setup

```python
from flask import Flask, render_template, request
from flask_socketio import SocketIO, emit
import chess
import chess.engine

app = Flask(__name__)
socketio = SocketIO(app)

engine = chess.engine.SimpleEngine.popen_uci("stockfish/stockfish-windows-x86-64-avx2.exe")
games = {}
```

| Variable | Purpose |
|----------|---------|
| `Flask` | Serves the web page |
| `SocketIO` | Real-time move events |
| `chess.Board()` | Server-side board state |
| `engine` | Stockfish AI |
| `games = {}` | Stores one board per `game_id` |

#### Route `/`

```python
@app.route('/')
def index():
    return render_template('index.html')
```

Returns the HTML page when you visit `http://127.0.0.1:5000`.

#### Socket Event `'move'`

```python
@socketio.on('move')
def handle_move(data):
    game_id = data['game_id']
    move = data['move']

    if game_id not in games:
        games[game_id] = chess.Board()
    elif data.get('reset'):
        games[game_id] = chess.Board()

    board = games[game_id]

    move_obj = chess.Move.from_uci(move)
    if move_obj in board.legal_moves:
        board.push(move_obj)
        emit('move', {'move': move}, broadcast=True, include_self=False)

        if data.get('vs_ai'):
            result = engine.play(board, chess.engine.Limit(time=0.1))
            board.push(result.move)
            emit('move', {'move': str(result.move)}, room=request.sid)
```

**Steps:**

1. Get or create a board for `game_id`
2. Parse move as UCI format (e.g. `"e2e4"`)
3. If legal → apply it and broadcast to other clients
4. If `vs_ai` → Stockfish replies in ~0.1 seconds and sends move only to that player

---

## Step-by-Step Lessons for Students

Use this as a **6-lesson** path from zero to a working game.

---

### Lesson 1: Environment & Static Board (Day 1)

**Goals:** Run Flask and show a chessboard with no logic yet.

**Steps:**

1. Install Python 3.
2. Create project folder: `chess Game/`
3. Install packages:
   ```bash
   pip install flask flask-socketio python-chess
   ```
4. Create minimal `app.py`:
   ```python
   from flask import Flask, render_template

   app = Flask(__name__)

   @app.route('/')
   def index():
       return render_template('index.html')

   if __name__ == '__main__':
       app.run(debug=True)
   ```
5. Create `templates/index.html` with chessboard.js only (no Socket.IO yet).
6. Create `static/script.js` that only initializes the board:
   ```javascript
   const board = Chessboard('board', { position: 'start', draggable: false });
   ```
7. Run: `python app.py` → open `http://127.0.0.1:5000`

**Explain:** Frontend libraries vs backend; what a route does.

---

### Lesson 2: Local Moves with chess.js (Day 2)

**Goals:** Drag pieces; illegal moves snap back.

**Steps:**

1. Add `draggable: true` and `onDrop` to Chessboard config.
2. Add `const game = new Chess()`.
3. In `handleMove`:
   - Call `game.move({ from, to, promotion: 'q' })`
   - If result is `null`, return `'snapback'`
4. Add `updateStatus()` for turn / check / checkmate.

**Explain:** chess.js holds the rules; chessboard.js is only visuals. FEN is a string that describes the board position.

**Check understanding:** Ask — *"What happens if you move a pawn three squares?"*

---

### Lesson 3: Flask-SocketIO Basics (Day 3)

**Goals:** Two browser tabs see the same moves.

**Steps:**

1. Change `app.py` to use Socket.IO:
   ```python
   from flask_socketio import SocketIO, emit
   socketio = SocketIO(app)
   socketio.run(app, debug=True)
   ```
2. Add Socket.IO script in HTML.
3. In `script.js`:
   - `const socket = io()`
   - On move: `socket.emit('move', { game_id, move })`
   - On receive: `socket.on('move', ...)` and update board
4. In `app.py`:
   ```python
   @socketio.on('move')
   def handle_move(data):
       emit('move', {'move': data['move']}, broadcast=True, include_self=False)
   ```

**Explain:** Client emits → server receives → server broadcasts → other clients update.

**Activity:** Two students open the same URL with the same `game_id` (hardcode it first) and take turns moving.

---

### Lesson 4: Server-Side Validation with python-chess (Day 4)

**Goals:** Server is the source of truth for move legality.

**Steps:**

1. Add `games = {}` and create `chess.Board()` per `game_id`.
2. Parse UCI: `chess.Move.from_uci("e2e4")`
3. Check `move_obj in board.legal_moves`
4. Call `board.push(move_obj)` then broadcast.

**Explain:** The client can be modified to cheat; the server must validate. UCI format: `e2e4`, `e7e8q` for promotion.

**Discussion:** Why do we validate on both client and server?

---

### Lesson 5: Add Stockfish AI (Day 5)

**Goals:** Play against the computer.

**Steps:**

1. Download Stockfish for your OS from [stockfishchess.org](https://stockfishchess.org/download/).
2. Place the executable in the `stockfish/` folder.
3. Update the path in `app.py`:
   ```python
   import chess.engine
   engine = chess.engine.SimpleEngine.popen_uci("stockfish/stockfish-windows-x86-64-avx2.exe")
   ```
4. After the player's move, if `vs_ai`:
   ```python
   result = engine.play(board, chess.engine.Limit(time=0.1))
   board.push(result.move)
   emit('move', {'move': str(result.move)}, room=request.sid)
   ```
5. Add `?vs_ai=true` URL parameter and a "Play vs AI" button.

**Explain:** UCI protocol; the AI thinks on the server, not in the browser.

---

### Lesson 6: Polish & Extensions (Day 6+)

**Goals:** Finish the project and add optional features.

**Suggested tasks (by difficulty):**

| Task | Difficulty |
|------|------------|
| Add "New Game" button (`reset: true`) | Easy |
| Let player choose promotion piece (not always queen) | Medium |
| Show move history | Medium |
| Fix multiplayer: share `game_id` via URL link | Medium |
| Add a chess clock / timer | Hard |
| Deploy online (Render, PythonAnywhere) | Hard |

---

## Key Concepts

### 1. UCI Move Format

Moves are sent as 4-character strings:

| Move | UCI String |
|------|------------|
| e2 → e4 | `"e2e4"` |
| Knight f3 → g5 | `"f3g5"` |
| Pawn promotes to queen | `"e7e8q"` |

### 2. Client vs Server Validation

| Location | Library | Why |
|----------|---------|-----|
| Browser | chess.js | Fast feedback — illegal moves snap back instantly |
| Server | python-chess | Trusted rules — prevents cheating, powers AI |

### 3. Socket.IO Events

| Event | Direction | Purpose |
|-------|-----------|---------|
| `move` | Client → Server | Player made a move |
| `move` | Server → Client(s) | Broadcast move to other players / send AI reply |

### 4. FEN (Forsyth-Edwards Notation)

A string that fully describes a board position. Example starting position:

```
rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1
```

Used by `board.position(game.fen())` to sync the visual board with chess.js state.

---

## Common Mistakes & Fixes

| Problem | Cause | Fix |
|---------|-------|-----|
| Board is blank | Libraries loaded in wrong order | Load jQuery → chessboard.js → your script last |
| `Chess is not defined` | Wrong chess.js build | Use `chess.min.js` 0.10.3 UMD from CDN |
| AI doesn't move | Stockfish path is wrong | Match OS and filename in `app.py` line 11 |
| Moves don't sync between tabs | Different `game_id` per tab | Share the same ID or pass via URL param |
| Illegal move accepted | Only client-side validation | Add server `legal_moves` check in `app.py` |
| Board out of sync after remote move | Forgot to update visual board | Call `board.position(game.fen())` after every `game.move()` |

---

## Homework Checklist

Students should be able to check off each item:

- [ ] Flask serves the page with a draggable board
- [ ] chess.js validates moves locally (illegal moves snap back)
- [ ] Socket.IO sends and receives moves
- [ ] Server stores games in the `games` dictionary
- [ ] Server validates moves with python-chess
- [ ] AI mode works with Stockfish
- [ ] Status text shows turn, check, and checkmate

---

## Demo Script for Teachers

Use this when presenting the finished project:

1. **Two-player demo:** Open two browser tabs on the same URL. Move on one tab — the other updates automatically.
2. **Vs AI demo:** Click "Play vs AI" or visit `?vs_ai=true`. Play as White — Black replies automatically.
3. **Illegal move demo:** Try moving a pawn backward — the piece snaps back.
4. **Checkmate demo (optional):** Play Scholar's Mate — status shows the winner.

---

## Running the Project

```bash
# Install dependencies
pip install flask flask-socketio python-chess

# Start the server
python app.py

# Open in browser
# Two-player:  http://127.0.0.1:5000
# Vs AI:       http://127.0.0.1:5000?vs_ai=true
```

---

*Created for teaching the Chess Game project — Flask + Socket.IO + Stockfish.*
