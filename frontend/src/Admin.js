import React, { useEffect, useState } from "react";

function Admin() {
  const [games, setGames] = useState([]);
  const [filter, setFilter] = useState("all");
  const [selectedGame, setSelectedGame] = useState(null);

  const getPlayerLabel = (game, playerId) => {
    return (
      game.playerNames?.[playerId] ||
      game.socketMap?.[playerId] ||
      playerId
    );
  };

  useEffect(() => {
    const loadGames = () => {
      fetch("http://localhost:3001/admin/games")
        .then((res) => res.json())
        .then((data) => {
          setGames(Object.entries(data));
        });
    };

    loadGames();
    const interval = setInterval(loadGames, 2000);

    return () => clearInterval(interval);
  }, []);

  const filteredGames = games.filter(([_, game]) => {
    if (filter === "all") return true;
    return game.status === filter;
  });

  // 🔥 VIEW: SINGLE GAME (DETAILS)
  if (selectedGame) {
    const { code, game } = selectedGame;

    return (
      <div style={{ padding: 20 }}>
        <button onClick={() => setSelectedGame(null)}>
          ← Back
        </button>

        <h2>Game Code: {code}</h2>
        <p><b>Status:</b> {game.status}</p>

        <h3>Players</h3>
        {game.players.map((p) => (
          <p key={p}>{getPlayerLabel(game, p)}</p>
        ))}

        <h3>Total Scores</h3>
        {Object.entries(game.scores).map(([id, score]) => (
          <p key={id}>
            <b>{getPlayerLabel(game, id)}</b>: {score}
          </p>
        ))}

        <h3>Round History</h3>
        {game.roundHistory?.map((round, i) => (
          <div
            key={i}
            style={{
              border: "1px solid gray",
              margin: 10,
              padding: 10,
            }}
          >
            <b>Round {round.round}</b>

            <h4>Choices</h4>
            {Object.entries(round.choices).map(([id, c]) => (
              <p key={id}>
                {getPlayerLabel(game, id)}: {c}
              </p>
            ))}

            <h4>Score Change</h4>
            {Object.entries(round.scoreChange).map(([id, s]) => (
              <p key={id}>
                {getPlayerLabel(game, id)}: {s}
              </p>
            ))}
          </div>
        ))}
      </div>
    );
  }

  // 🔥 VIEW: LIST (OVERVIEW)
  return (
    <div style={{ padding: 20 }}>
      <h1>Admin Panel</h1>

      <select value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="all">All</option>
        <option value="waiting">Waiting</option>
        <option value="ongoing">Ongoing</option>
        <option value="discussion">Discussion</option>
        <option value="finished">Finished</option>
        <option value="abandoned">Abandoned</option>
        <option value="disconnected">Disconnected</option>
      </select>

      <div style={{ marginTop: 20 }}>
        {filteredGames.map(([code, game]) => (
          <div
            key={code}
            onClick={() => setSelectedGame({ code, game })}
            style={{
              border: "1px solid black",
              padding: 15,
              marginBottom: 10,
              cursor: "pointer",
            }}
          >
            <h3>Game Code: {code}</h3>
            <p><b>Status:</b> {game.status}</p>

            <p><b>Players:</b></p>
            {game.players.map((p) => (
              <span
                key={p}
                style={{
                  marginRight: 10,
                  padding: "2px 6px",
                  background: "#eee",
                  borderRadius: 5,
                }}
              >
                {getPlayerLabel(game, p)}
              </span>
            ))}

            <p style={{ marginTop: 10 }}>
              <b>Total Scores:</b>
            </p>

            {Object.entries(game.scores).map(([id, score]) => (
              <p key={id}>
                {getPlayerLabel(game, id)}: {score}
              </p>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default Admin;