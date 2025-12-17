const express = require("express");
const socket = require("socket.io");
const { Chess } = require("chess.js");
const http = require("http");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = socket(server);

const chess = new Chess();

// ✅ Proper player storage
let players = {
  white: null,
  black: null,
};

app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  res.render("index", { title: "Chess Game" });
});

io.on("connection", (socket) => {
  console.log("Connected:", socket.id);

  // ✅ Assign roles
  if (!players.white) {
    players.white = socket.id;
    socket.emit("playerRole", "w");
  } else if (!players.black) {
    players.black = socket.id;
    socket.emit("playerRole", "b");
  } else {
    socket.emit("spectatorRole");
  }

  // ✅ Send board state on connect
  socket.emit("boardState", chess.fen());

  // ✅ Handle moves
  socket.on("move", (move) => {
    try {
      // Enforce turn rules
      if (chess.turn() === "w" && socket.id !== players.white) return;
      if (chess.turn() === "b" && socket.id !== players.black) return;

      const result = chess.move(move);
      if (!result) {
        socket.emit("invalidMove", move);
        return;
      }

      io.emit("move", move);
      io.emit("boardState", chess.fen());
    } catch (err) {
      console.error(err);
      socket.emit("invalidMove", move);
    }
  });

  // ✅ FIXED disconnect handler
  socket.on("disconnect", () => {
    console.log("Disconnected:", socket.id);

    if (socket.id === players.white) {
      players.white = null;
    } else if (socket.id === players.black) {
      players.black = null;
    }
  });
});

server.listen(3000, () => {
  console.log("Listening on :3000");
});
