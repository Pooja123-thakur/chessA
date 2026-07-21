# `app.py` — Backend Server

Flask app that serves the web page, relays moves between players over
Socket.IO, and asks Stockfish for a reply move in single-player mode.

## Imports & setup (lines 1–14)

```python
from flask import Flask, render_template, request
from flask_socketio import SocketIO, emit
import chess
import chess.engine

app = Flask(__name__)
app.config['SECRET_KEY'] = 'secret!'
socketio = SocketIO(app)

engine = chess.engine.SimpleEngine.popen_uci("stockfish/stockfish-windows-x86-64-avx2.exe")

games = {}
```

| Name | Role |
|---|---|
| `Flask` | Serves `index.html` and hosts the app |
| `SocketIO` | Real-time, bidirectional events between browser and server |
| `chess` / `chess.engine` | [python-chess](https://python-chess.readthedocs.io/) — board state, legal-move checking, and the UCI engine interface |
| `engine` | A running Stockfish process, launched once at startup and reused for every move it's asked to make |
| `games` | In-memory dict mapping `game_id → chess.Board()`. There is no database — all state is lost on restart |

The Stockfish path is hard-coded to the Windows binary; on macOS/Linux this
line needs to point at the matching executable in `stockfish/`.

## Route: `/` (lines 16–18)

```python
@app.route('/')
def index():
    return render_template('index.html')
```

A single page for the whole app — everything else happens over Socket.IO,
not additional HTTP routes.

## Socket event: `move` (lines 20–44)

Fired whenever a client emits `'move'` (see `static/script.js.md` for the
client side).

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

    try:
        move_obj = chess.Move.from_uci(move)
        if move_obj in board.legal_moves:
            board.push(move_obj)
            emit('move', {'move': move}, broadcast=True, include_self=False)

            if data.get('vs_ai'):
                result = engine.play(board, chess.engine.Limit(time=0.1))
                board.push(result.move)
                emit('move', {'move': str(result.move)}, room=request.sid)
    except Exception as e:
        print(f"Invalid move: {e}")
```

Step by step:

1. **Look up or create the board.** Each browser tab generates its own
   random `game_id` (see `script.js`), so a fresh `chess.Board()` is created
   the first time that ID is seen. Sending `reset: true` restarts the same
   game.
2. **Parse the move.** `move` arrives as a UCI string like `"e2e4"` (see
   `script.js` — `source + target`) and is converted with
   `chess.Move.from_uci`.
3. **Validate server-side.** `move_obj in board.legal_moves` is the
   authoritative legality check — the client's `chess.js` validation can be
   bypassed, so nothing is trusted until it passes here too.
4. **Apply and broadcast.** `board.push(move_obj)` updates server state;
   `emit('move', ..., broadcast=True, include_self=False)` sends the move to
   every *other* connected client (the player who made the move already
   applied it locally).
5. **AI reply (single-player only).** If `data['vs_ai']` is truthy, Stockfish
   is given 0.1 seconds (`chess.engine.Limit(time=0.1)`) to pick a reply,
   which is applied and sent back — but only to the *same* socket
   (`room=request.sid`), since there's no second human player to broadcast
   to.
6. **Errors are swallowed.** Any exception (bad UCI string, illegal move,
   engine failure) is caught and logged to the server console; the client
   gets no error event, so a rejected move simply has no visible effect
   beyond what the client already did locally.

## Entry point (lines 46–47)

```python
if __name__ == '__main__':
    socketio.run(app, debug=True)
```

Runs the dev server with Flask's debug reloader. `debug=True` is not meant
for production use.

## Known limitations worth knowing about

- **No cleanup**: `games` grows forever — every `game_id` ever seen stays in
  memory for the life of the process.
- **No move ordering / turn enforcement beyond legality**: `board.push`
  trusts that legal-move membership is sufficient; python-chess itself
  tracks whose turn it is, so an out-of-turn move is already rejected by
  `legal_moves`.
- **Single shared `engine`**: one Stockfish process serves every game
  sequentially. Under concurrent load this becomes a bottleneck since calls
  aren't parallelized per game.
