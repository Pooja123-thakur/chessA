// Wait until the page's HTML is fully loaded before running any code,
// so that #board, #aiToggle, and the CDN libraries (Chess, io, Chessboard) all exist.
document.addEventListener('DOMContentLoaded', function () {
    const game = new Chess();      // chess.js instance: tracks the game's rules — turn, legal moves, check/checkmate/stalemate
    const socket = io();           // opens a Socket.IO connection to the Flask-SocketIO server

    // Read the current page URL's query string, e.g. "?vs_ai=true"
    const urlParams = new URLSearchParams(window.location.search);
    let vsAI = urlParams.get("vs_ai") === "true";   // true only if "?vs_ai=true" is present -> single-player vs Stockfish

    // Create the visual, draggable chessboard inside <div id="board">
    const board = Chessboard('board', {
        position: 'start',              // start from the standard opening position
        draggable: true,                // allow the user to drag pieces
        onDrop: handleMove,             // called automatically whenever a piece is dropped on a square
        pieceTheme: 'https://chessboardjs.com/img/chesspieces/wikipedia/{piece}.png'  // where piece images come from
    });

    // Random ID for this game session, e.g. "game_a1b2c3d4e"
    // Used to tell the server which board this browser tab belongs to.
    let gameId = "game_" + Math.random().toString(36).substring(2, 11);

    // --- Build the status line ("White's turn", "Check!", etc.) ---
    const statusDiv = document.createElement("div");   // create an empty <div> in memory
    statusDiv.style.textAlign = "center";
    statusDiv.style.fontWeight = "bold";
    statusDiv.style.marginTop = "10px";
    document.body.appendChild(statusDiv);               // add it to the end of <body>

    // --- Build the "White: ... / Black: ..." label above the board ---
    const playerInfoDiv = document.createElement("div");
    playerInfoDiv.style.textAlign = "center";
    playerInfoDiv.innerHTML = vsAI
        ? "White: Player<br>Black: AI"          // single-player mode label
        : "White: Player 1<br>Black: Player 2"; // two-player mode label
    // Insert this label right before the board element, so it appears above it
    document.body.insertBefore(playerInfoDiv, document.getElementById("board"));

    // Reads the current state of `game` and writes a human-readable sentence into statusDiv.
    // Called after every move (local or received from the server).
    function updateStatus() {
        let status = "";

        if (game.in_checkmate()) {
            // game.turn() is the side who is now stuck in checkmate, so the winner is the other side
            status = game.turn() === 'w'
                ? "Checkmate! Black wins!"
                : "Checkmate! White wins!";
        } else if (game.in_stalemate()) {
            status = "Draw by stalemate!";
        } else if (game.in_check()) {
            status = (game.turn() === 'w' ? "White" : "Black") + " is in check!";
        } else {
            status = (game.turn() === 'w' ? "White" : "Black") + "'s turn";
        }

        statusDiv.textContent = status;   // display the computed sentence
    }

    // Called by chessboard.js whenever the player drops a dragged piece.
    // `source` and `target` are square names, e.g. "e2" and "e4".
    function handleMove(source, target) {
        // Ask chess.js to validate and apply the move locally first
        const move = game.move({
            from: source,
            to: target,
            promotion: 'q'   // if this move is a pawn promotion, always promote to a queen
        });

        // game.move() returns null if the move breaks the rules (wrong piece, own king left in check, etc.)
        if (move === null) return 'snapback';   // tell chessboard.js to animate the piece back to its origin square

        // Move was legal locally -> tell the server about it
        socket.emit('move', {
            game_id: gameId,        // which game/board this move belongs to
            move: source + target,  // encode as a 4-character UCI string, e.g. "e2e4"
            vs_ai: vsAI              // tells the server whether to also compute an AI reply
        });

        updateStatus();   // refresh "White's turn" / "Check!" text after this move
    }

    // "Play vs AI" button: reload the page with ?vs_ai=true added to the URL.
    // The page reload re-runs this whole script with vsAI now true.
    document.getElementById('aiToggle').addEventListener('click', function () {
        window.location.href = "?vs_ai=true"; // Reload with AI mode
    });

    // Fires when the server sends a 'move' event back to this browser —
    // either the other player's move, or Stockfish's AI reply.
    socket.on('move', function (data) {
        game.move({
            from: data.move.substring(0, 2),   // first 2 characters = source square, e.g. "e2"
            to: data.move.substring(2, 4)      // next 2 characters = target square, e.g. "e4"
        });
        board.position(game.fen());   // redraw the visual board to match chess.js's new position (FEN string)
        updateStatus();                // refresh the status text for this new position
    });

    updateStatus();   // show the initial status ("White's turn") as soon as the page loads
});
