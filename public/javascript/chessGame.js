const socket = io();
const chess = new Chess();
const boardElement = document.querySelector(".chessboard");

let sourceSquare = null;
let playerRole = null; // "w" | "b"

// const renderBoard = () => {
//   const board = chess.board();
//   boardElement.innerHTML = "";

//   const rows = playerRole === "b" ? [...board].reverse() : board;

//   rows.forEach((row, rIndex) => {
//     const cols = playerRole === "b" ? [...row].reverse() : row;

//     cols.forEach((square, cIndex) => {
//       const realRow = playerRole === "b" ? 7 - rIndex : rIndex;
//       const realCol = playerRole === "b" ? 7 - cIndex : cIndex;

//       const squareElement = document.createElement("div");
//       squareElement.className = `square ${
//         (realRow + realCol) % 2 === 0 ? "light" : "dark"
//       }`;

//       squareElement.dataset.row = realRow;
//       squareElement.dataset.col = realCol;

//       // DROP TARGET
//       squareElement.addEventListener("dragover", (e) => e.preventDefault());

//       squareElement.addEventListener("drop", (e) => {
//         e.preventDefault();
//         if (!sourceSquare) return;

//         handleMove(sourceSquare, {
//           row: realRow,
//           col: realCol,
//         });

//         sourceSquare = null;
//       });

//       if (square) {
//         const pieceElement = document.createElement("div");
//         pieceElement.className = `piece ${
//           square.color === "w" ? "white" : "black"
//         }`;

//         pieceElement.textContent = getPieceUnicode(square);

//         // ✅ ALLOW DRAG IF ROLE MATCHES
//         pieceElement.draggable =
//           playerRole === square.color || playerRole === null;

//         pieceElement.addEventListener("dragstart", (e) => {
//           sourceSquare = { row: realRow, col: realCol };
//           pieceElement.classList.add("dragging");
//           e.dataTransfer.setData("text/plain", "");
//         });

//         pieceElement.addEventListener("dragend", () => {
//           pieceElement.classList.remove("dragging");
//         });

//         squareElement.appendChild(pieceElement);
//       }

//       boardElement.appendChild(squareElement);
//     });
//   });
// };

const renderBoard = () => {
  const board = chess.board();
  boardElement.innerHTML = "";

  // 👇 Flip board for black player
  const boardToRender =
    playerRole === "b" ? [...board].reverse() : board;

  boardToRender.forEach((row, visualRow) => {
    const cols =
      playerRole === "b" ? [...row].reverse() : row;

    cols.forEach((square, visualCol) => {
      // Map visual position to real chess position
      const realRow = playerRole === "b" ? 7 - visualRow : visualRow;
      const realCol = playerRole === "b" ? 7 - visualCol : visualCol;

      const squareElement = document.createElement("div");
      squareElement.className = `square ${
        (realRow + realCol) % 2 === 0 ? "light" : "dark"
      }`;

      squareElement.dataset.row = realRow;
      squareElement.dataset.col = realCol;

      // Drag over
      squareElement.addEventListener("dragover", (e) => e.preventDefault());

      // Drop
      squareElement.addEventListener("drop", () => {
        if (!sourceSquare) return;
        handleMove(sourceSquare, { row: realRow, col: realCol });
        sourceSquare = null;
      });

      if (square) {
        const pieceElement = document.createElement("div");
        pieceElement.className = `piece ${
          square.color === "w" ? "white" : "black"
        }`;

        pieceElement.textContent = getPieceUnicode(square);

        // ✅ Allow dragging only own pieces
        pieceElement.draggable = square.color === playerRole;

        pieceElement.addEventListener("dragstart", (e) => {
          sourceSquare = { row: realRow, col: realCol };
          e.dataTransfer.setData("text/plain", "");
        });

        squareElement.appendChild(pieceElement);
      }

      boardElement.appendChild(squareElement);
    });
  });
};


const handleMove = (from, to) => {
  const move = {
    from: `${String.fromCharCode(97 + from.col)}${8 - from.row}`,
    to: `${String.fromCharCode(97 + to.col)}${8 - to.row}`,
    promotion: "q",
  };

  const result = chess.move(move);
  if (!result) return;

  socket.emit("move", move);
  renderBoard();
};

const getPieceUnicode = (piece) => {
  const map = {
    p: "♟",
    r: "♜",
    n: "♞",
    b: "♝",
    q: "♛",
    k: "♚",
  };
  return map[piece.type];
};

/* SOCKET EVENTS */
socket.on("playerRole", (role) => {
  playerRole = role; // "w" or "b"
  renderBoard();
});

socket.on("spectatorRole", () => {
  playerRole = null;
  renderBoard();
});

socket.on("boardState", (fen) => {
  chess.load(fen);
  renderBoard();
});

socket.on("move", (move) => {
  chess.move(move);
  renderBoard();
});

renderBoard();
console.log("ChessGame loaded");
