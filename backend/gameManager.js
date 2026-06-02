const games = {};

function createGame(
  playerId,
  token,
  playerName
) {

  const code = Math.random()
    .toString(36)
    .substring(2, 8)
    .toUpperCase();

  games[code] = {

  code,

  status: "waiting",

  players: [token],

  playerNames: {
    [token]: playerName
  },

  socketMap: {
    [token]: playerId
  },

  scores: {
    [token]: 0
  },

    choices: {},

    round: 1,

    roundHistory: [],

    discussionOpen: false,

    discussionVotes: {},

    chatMessages: [],

    disconnectedPlayers: {},

    disconnectTimers: {},

    winners: [],

    createdAt: new Date()
  };

  return code;
}

function joinGame(
  code,
  playerId,
  token,
  playerName
) {

  const game = games[code];

  if (!game) return false;

  // reconnect
  if (game.players.includes(token)) {

    game.socketMap[token] = playerId;

    game.status = "ongoing";

    return {
      reconnected: true,
      game
    };
  }

  // max 2 players
  if (game.players.length >= 2) {
    return false;
  }

  game.players.push(token);

  game.playerNames[token] =
  playerName;

  game.socketMap[token] = playerId;

  game.scores[token] = 0;

  game.status = "ongoing";

  return {
    reconnected: false,
    game
  };
}

function makeChoice(code, playerId, choice) {
  const game = games[code];

  if (!game) {
    return { error: "Invalid game code" };
  }

  if (game.status !== "ongoing") {
    return { error: "Game is not active" };
  }

  const token = game.players.find(
  p => game.socketMap[p] === playerId
);

game.choices[token] = choice;

  // așteptăm ambii jucători
  if (Object.keys(game.choices).length < 2) {
    return null;
  }

  const result = calculateRound(game);

  return result;
}

function calculateRound(game) {
  const [p1, p2] = game.players;

  const c1 = game.choices[p1];
  const c2 = game.choices[p2];

  let s1 = 0;
  let s2 = 0;

  // reguli RED/BLUE
  if (c1 === "RED" && c2 === "RED") {
    s1 = 3;
    s2 = 3;
  } else if (c1 === "BLUE" && c2 === "BLUE") {
    s1 = 1;
    s2 = 1;
  } else if (c1 === "RED" && c2 === "BLUE") {
    s1 = 5;
    s2 = 0;
  } else if (c1 === "BLUE" && c2 === "RED") {
    s1 = 0;
    s2 = 5;
  }

  // rounds 9 și 10 = scor dublu
  if (game.round === 9 || game.round === 10) {
    s1 *= 2;
    s2 *= 2;
  }

  game.scores[p1] += s1;
  game.scores[p2] += s2;
  game.status = "ongoing";

  // salvăm history
  game.roundHistory.push({
    round: game.round,

    choices: {
      [p1]: c1,
      [p2]: c2
    },

    scoreChange: {
      [p1]: s1,
      [p2]: s2
    },

    totalScores: {
      ...game.scores
    }
  });

  const roundResult = {
    round: game.round,
    playerNames: game.playerNames,

    choices: {
      [p1]: c1,
      [p2]: c2
    },

    scoreChange: {
      [p1]: s1,
      [p2]: s2
    },

    totalScores: {
      ...game.scores
    }
  };

  // reset choices
  game.choices = {};

  // verificăm dacă jocul s-a terminat
  if (game.round === 10) {
    game.status = "finished";
    finishGame(game);
  } else {
    game.round++;
  }

  return roundResult;
}

function finishGame(game) {

  const scores = game.scores;

  const players = Object.keys(scores);

  let highestScore = -Infinity;

  // găsim scorul maxim
  players.forEach((player) => {

    if (scores[player] > highestScore) {

      highestScore = scores[player];
    }
  });

  // winner = doar cei cu scor maxim
  game.winners = players.filter(
    player =>
      scores[player] === highestScore
  );

  game.status = "finished";

  game.finishedAt = new Date();
}

function voteDiscussion(code, playerId, answer) {
  const game = games[code];

  if (!game) return null;

  game.discussionVotes[playerId] = answer;

  if (Object.keys(game.discussionVotes).length < 2) {
    return {
      waiting: true
    };
  }

  const votes = Object.values(game.discussionVotes);

  const allAccepted = votes.every(v => v === "YES");

  if (allAccepted) {

  game.discussionOpen = true;

  game.status = "discussion";

  game.chatMessages = [];

  return {
    open: true
  };
}

  game.discussionVotes = {};

  return {
    open: false
  };
}

function stopDiscussion(code) {
  const game = games[code];

  if (!game) return;

  game.discussionOpen = false;

  game.chatMessages = [];

  game.discussionVotes = {};

  game.status = "ongoing";
}

function addChatMessage(code, playerId, message) {
  const game = games[code];

  if (!game) return;

  if (!game.discussionOpen) return;

  game.chatMessages.push({
    id: Date.now(),
    playerId,
    message
  });

  return game.chatMessages;
}

function disconnectPlayer(code, playerId) {

  const game = games[code];

  if (!game) return;

  game.disconnectedPlayers[playerId] = Date.now();

  game.status = "disconnected";

  game.disconnectTimers[playerId] = setTimeout(() => {

    abandonGame(code, playerId);

  }, 10 * 60 * 1000); // 10 minute
}

function reconnectPlayer(code, oldPlayerId, newPlayerId) {

  const game = games[code];

  if (!game) return false;

  const disconnectedAt =
    game.disconnectedPlayers[oldPlayerId];

  if (!disconnectedAt) return false;

  const index =
    game.players.indexOf(oldPlayerId);

  if (index === -1) return false;

  game.players[index] = newPlayerId;

  game.scores[newPlayerId] =
    game.scores[oldPlayerId];

  delete game.scores[oldPlayerId];

  clearTimeout(
    game.disconnectTimers[oldPlayerId]
  );

  delete game.disconnectTimers[oldPlayerId];

  delete game.disconnectedPlayers[oldPlayerId];

  game.status = "ongoing";

  return true;
}

function abandonGame(code, socketId) {

  const game = games[code];

  if (!game) return;

  const loserToken = game.players.find(
    token =>
      game.socketMap[token] === socketId
  );

  game.status = "abandoned";

  game.finishedAt = new Date();

  game.loser = loserToken;

  game.winners = game.players.filter(
    p => p !== loserToken
  );
}

function getGames() {
  return games;
}

function getGame(code) {
  return games[code];
}

module.exports = {
  createGame,
  joinGame,
  makeChoice,
  getGames,
  getGame,
  voteDiscussion,
  stopDiscussion,
  addChatMessage,
  disconnectPlayer,
  reconnectPlayer,
  abandonGame
};