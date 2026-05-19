import React, { useEffect, useState } from "react";

function Admin() {

  const getPlayerLabel = (game, playerId) => {

  const ids = Object.keys(game.scores);

  const index = ids.indexOf(playerId);

  return `Player ${index + 1}`;
};

  const [games, setGames] = useState([]);

  const [filter, setFilter] = useState("all");

  useEffect(() => {

  const loadGames = () => {

    fetch("http://localhost:3001/admin/games")
      .then(res => res.json())
      .then(data => {

        const gamesArray =
          Object.entries(data);

        setGames(gamesArray);
      });
  };

  loadGames();

  const interval = setInterval(
    loadGames,
    2000
  );

  return () => clearInterval(interval);

}, []);

  const filteredGames = games.filter(
    ([code, game]) => {

      if (filter === "all") return true;

      return game.status === filter;
    }
  );

  return (

    <div>

      <h1>Admin Page</h1>

      <select
        value={filter}
        onChange={(e) =>
          setFilter(e.target.value)
        }
      >
        <option value="all">All</option>

        <option value="waiting">
          Waiting
        </option>

        <option value="ongoing">
          Ongoing
        </option>

        <option value="discussion">
          Discussion
        </option>

        <option value="finished">
          Finished
        </option>

        <option value="abandoned">
          Abandoned
        </option>

        <option value="disconnected">
          Disconnected
        </option>

      </select>

      {filteredGames.map(([code, game]) => (

        <div
          key={code}
          style={{
            border: "1px solid black",
            margin: 20,
            padding: 20
          }}
        >

          <h2>Game Code: {code}</h2>

          <p>
            <b>Status:</b> {game.status}
          </p>

          <p>
            <b>Players:</b>
          </p>

          <pre>
            {JSON.stringify(
              game.players,
              null,
              2
            )}
          </pre>

          <p>
            <b>Total Scores:</b>
          </p>

          <pre>
            {JSON.stringify(
              game.scores,
              null,
              2
            )}
          </pre>

          <h3>Round History</h3>

          {game.roundHistory?.map(
            (roundData, index) => (

              <div
                key={index}
                style={{
                  border: "1px solid gray",
                  marginBottom: 10,
                  padding: 10
                }}
              >

                <p>
                  <b>
                    Round {roundData.round}
                  </b>
                </p>

                <div>

  {Object.entries(
    roundData.choices
  ).map(([playerId, choice]) => (

    <p key={playerId}>

      <b>
        {getPlayerLabel(
          game,
          playerId
        )}
      </b>

      : {choice}

    </p>
  ))}

</div>

                <div>

  {Object.entries(
    roundData.scoreChange
  ).map(([playerId, score]) => (

    <p key={playerId}>

      <b>
        {getPlayerLabel(
          game,
          playerId
        )}
      </b>

      : {score}

    </p>
  ))}

</div>

              </div>
            )
          )}

        </div>
      ))}

    </div>
  );
}

export default Admin;