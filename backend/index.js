const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const gameManager = require("./gameManager");

const app = express();

app.use(cors());
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*"
  }
});

// TEST BACKEND
app.get("/", (req, res) => {
  res.send("Backend RED + BLUE is running");
});

// ADMIN API
app.get("/admin/games", (req, res) => {

  const games = gameManager.getGames();

  const cleanGames = {};

  for (const code in games) {

    const game = games[code];

    cleanGames[code] = {
  code: game.code,
  status: game.status,
  players: game.players,
  playerNames: game.playerNames,
  scores: game.scores,
  roundHistory: game.roundHistory,
  round: game.round,
  winners: game.winners,
  createdAt: game.createdAt
};
  }

  res.json(cleanGames);
});

// SOCKET CONNECTION
io.on("connection", (socket) => {

  console.log("User connected:", socket.id);

  // CREATE GAME
  socket.on("create_game", ({ token, name }) => {

  const code = gameManager.createGame(
    socket.id,
    token,
    name
  );

  socket.emit("game_created", code);
});

  // JOIN GAME
socket.on("join_game", ({ code, token, name }) => {

  const result = gameManager.joinGame(
    code,
    socket.id,
    token,
    name
  );

  if (!result) {
    socket.emit("join_result", false);
    return;
  }

  socket.emit("join_result", true);

  const game = result.game;

  // reconnect restore
  if (result.reconnected) {

    socket.emit("restore_state", {

      round: game.round,

      scores: game.scores,

      status: game.status,

      roundHistory: game.roundHistory
    });
  }

  if (game.players.length === 2) {

    io.emit("game_started");
  }
});

  // MAKE CHOICE
  socket.on("make_choice", ({ code, choice }) => {

    const result = gameManager.makeChoice(
      code,
      socket.id,
      choice
    );

    console.log("MAKE CHOICE RESULT:", result);

    if (!result) return;

    io.emit("round_result", result);

    // DISCUSSION PHASE
    if (result.round === 4 || result.round === 8) {

      io.emit("discussion_phase");
    }

    // GAME FINISHED
    const game = gameManager.getGame(code);

    if (game.status === "finished") {

      io.emit("game_finished", {
  winners: game.winners,
  scores: game.scores,
  playerNames: game.playerNames
});
    }
  });

  // DISCUSSION VOTE
  socket.on("discussion_vote", ({ code, answer }) => {

    const result = gameManager.voteDiscussion(
      code,
      socket.id,
      answer
    );

    io.emit("discussion_result", result);
  });

  // CHAT MESSAGE
  socket.on("chat_message", ({ code, message }) => {

    const messages = gameManager.addChatMessage(
      code,
      socket.id,
      message
    );

    io.emit("chat_update", messages);
  });

  // STOP DISCUSSION
  socket.on("stop_discussion", (code) => {

    gameManager.stopDiscussion(code);

    io.emit("discussion_stopped");
  });

  socket.on("withdraw_game", (code) => {

  gameManager.abandonGame(
    code,
    socket.id
  );

  const game = gameManager.getGame(code);

io.emit("game_abandoned", {
  loser: game.loser,
  winners: game.winners,
  scores: game.scores,
  playerNames: game.playerNames
});
});

  // DISCONNECT
  socket.on("disconnect", () => {

  console.log("User disconnected:", socket.id);

  const games = gameManager.getGames();

  for (const code in games) {

    const game = games[code];

    if (game.players.includes(socket.id)) {

      gameManager.disconnectPlayer(
        code,
        socket.id
      );

      io.emit("player_disconnected", {
        code,
        playerId: socket.id
      });
    }
  }
});
});

// START SERVER
server.listen(3001, () => {

  console.log("Backend running on port 3001");
});