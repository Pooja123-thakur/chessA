from flask import Flask, render_template, request   # Flask: web server; render_template: renders HTML; request: gives access to the current client's socket id
from flask_socketio import SocketIO, emit            # SocketIO: adds real-time WebSocket support to Flask; emit: sends an event to client(s)
import chess                                          # python-chess: board state, move legality, check/checkmate rules
import chess.engine                                   # lets Python talk to a UCI engine like Stockfish

app = Flask(__name__)                # create the Flask application
app.config['SECRET_KEY'] = 'secret!' # required by Flask-SocketIO for session security
socketio = SocketIO(app)             # wrap the Flask app with Socket.IO support

# Stockfish engine path — adjust for your OS
# Launches the Stockfish executable once and keeps it running as a subprocess for the whole life of the server.
engine = chess.engine.SimpleEngine.popen_uci("stockfish/stockfish-windows-x86-64-avx2.exe")

# Store active games
# Maps game_id (string) -> chess.Board() so each browser tab/session can have its own independent game.
# This is in-memory only: it resets whenever the server restarts.
games = {}

@app.route('/')          # handles GET requests to http://127.0.0.1:5000/
def index():
    return render_template('index.html')   # serve the main (and only) HTML page

@socketio.on('move')             # runs whenever a client emits a 'move' event (see static/script.js)
def handle_move(data):
    game_id = data['game_id']    # which game this move belongs to
    move = data['move']          # the move as a UCI string, e.g. "e2e4"

    if game_id not in games:
        games[game_id] = chess.Board()      # first move ever seen for this game_id -> start a fresh board
    elif data.get('reset'):
        games[game_id] = chess.Board()      # client explicitly asked for a new game -> reset the board

    board = games[game_id]       # the chess.Board() object that holds this game's current position

    try:
        move_obj = chess.Move.from_uci(move)         # parse "e2e4" into a Move object
        if move_obj in board.legal_moves:            # server-side legality check (never trust the client)
            board.push(move_obj)                      # apply the move to the server's board
            # tell every OTHER connected client about this move (not the sender, who already applied it locally)
            emit('move', {'move': move}, broadcast=True, include_self=False)

            # AI move if single-player
            if data.get('vs_ai'):
                # ask Stockfish for its best move, thinking for at most 0.1 seconds
                result = engine.play(board, chess.engine.Limit(time=0.1))
                board.push(result.move)                          # apply Stockfish's move to the server board
                # send the AI's move back, but only to the player who triggered it (their own socket id)
                emit('move', {'move': str(result.move)}, room=request.sid)
    except Exception as e:
        # bad UCI string, illegal move, or engine error -> log it and ignore; the client gets no error event
        print(f"Invalid move: {e}")

if __name__ == '__main__':
    socketio.run(app, debug=True)   # start the dev server with Socket.IO support and Flask's debug reloader

# Simple way to explain to students
# JavaScript (Frontend): Handles the user interface, lets players move pieces, updates the board, and communicates with the server.
# Python (Backend): Receives moves, validates them using chess rules, manages multiple games, generates AI moves with Stockfish, and sends updates back to the browser.
