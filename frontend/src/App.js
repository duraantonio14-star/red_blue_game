import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import Admin from "./Admin";

const socket = io("http://localhost:3001");
const PLAYER_TOKEN =
  localStorage.getItem("playerToken")
  || Math.random().toString(36).substring(2);
  localStorage.setItem(
  "playerToken",
  PLAYER_TOKEN
);

function App() {  
  const [gameCode, setGameCode] = useState("");
  const [inputCode, setInputCode] = useState("");
  const [status, setStatus] = useState("");
  const [result, setResult] = useState(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [currentRound, setCurrentRound] = useState(null);
  const [discussionPhase, setDiscussionPhase] = useState(false);
  const [discussionOpen, setDiscussionOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [discussionStatus, setDiscussionStatus] = useState("");
  const [gameStarted, setGameStarted] = useState(false);
  const [gameFinished, setGameFinished] =
  useState(false);

  const [winnerData, setWinnerData] =
  useState(null);
  const [playerName, setPlayerName] = useState(
  localStorage.getItem("playerName") || ""
);
function resetGameState() {

  setResult(null);

  setCurrentRound(null);

  setDiscussionPhase(false);

  setDiscussionOpen(false);

  setChatMessages([]);

  setChatInput("");

  setDiscussionStatus("");

  setGameStarted(false);

  setGameFinished(false);

  setWinnerData(null);

  setStatus("");
}

const getPlayerLabel = (playerId) => {

  if (
    result &&
    result.playerNames &&
    result.playerNames[playerId]
  ) {
    return result.playerNames[playerId];
  }

  if (
    winnerData &&
    winnerData.playerNames &&
    winnerData.playerNames[playerId]
  ) {
    return winnerData.playerNames[playerId];
  }

  return playerId;
};

useEffect(() => {

  socket.on("game_created", (code) => {
    setGameCode(code);
    setInputCode(code);
    setGameFinished(false);
    setWinnerData(null);
    setStatus("Game created. Share the code.");
  });

  socket.on("game_started", () => {

  setGameStarted(true);

  setStatus("Game started!");
  });

  socket.on("join_result", (success) => {
    setStatus(success ? "Joined game!" : "Failed to join game.");
  });

  socket.on("round_result", (data) => {

    console.log("ROUND RESULT:", data);

    setResult(data);

    if (data.round < 10) {
  setCurrentRound(data.round + 1);
} else {
  setCurrentRound(10);
}
  });

  socket.on("game_finished", (data) => {

  setGameFinished(true);

  setWinnerData(data);
  });

  socket.on("discussion_phase", () => {
    setDiscussionPhase(true);
    setDiscussionStatus("");
  });

  socket.on("discussion_result", (result) => {

    if (result.waiting) {
      setDiscussionStatus("Waiting for other player...");
      return;
    }

    if (result.open) {

      setDiscussionOpen(true);

      setDiscussionPhase(false);

      setDiscussionStatus("");

    } else {

      setDiscussionPhase(false);

      setDiscussionOpen(false);

      setDiscussionStatus(
        "The other player refused discussion."
      );
    }
  });

  socket.on("chat_update", (messages) => {
    setChatMessages(messages);
  });

  socket.on("player_disconnected", () => {

  setStatus(
    "Other player disconnected. Waiting reconnect..."
  );
  });

  socket.on("game_abandoned", (data) => {

  setGameFinished(true);

  setWinnerData(data);
});
  socket.on("restore_state", (data) => {

  setCurrentRound(data.round);

  setGameStarted(true);

  setStatus("Reconnected to game!");

  // ultimul rezultat
  if (data.roundHistory.length > 0) {

    const lastRound =
      data.roundHistory[
        data.roundHistory.length - 1
      ];

    setResult(lastRound);
  }
  });



  socket.on("discussion_stopped", () => {

    setDiscussionOpen(false);

    setChatMessages([]);

    setChatInput("");

    setDiscussionStatus("Discussion ended.");
  });

  return () => {

    socket.off("game_created");

    socket.off("game_started");

    socket.off("join_result");

    socket.off("round_result");

    socket.off("game_finished");

    socket.off("discussion_phase");

    socket.off("discussion_result");

    socket.off("chat_update");

    socket.off("discussion_stopped");

    socket.off("restore_state");
  };

}, []);

  return (
  <div style={{ padding: 40 }}>

    <button onClick={() => setShowAdmin(!showAdmin)}>
      {showAdmin ? "Back to Game" : "Admin Page"}
    </button>

    {showAdmin ? (

      <Admin />

    ) : (

      <div>

        <h1>RED + BLUE Game</h1>
        <div style={{ marginBottom: 20 }}>
  <input
    placeholder="Enter your name"
    value={playerName}
    onChange={(e) => {
      setPlayerName(e.target.value);
      localStorage.setItem(
        "playerName",
        e.target.value
      );
    }}
  />
</div>

{playerName && (
  <h3>
    Playing as: {playerName}
  </h3>
)}

        <button
  disabled={!playerName.trim()}
  onClick={() => {

  resetGameState();

  socket.emit("create_game", {
    token: PLAYER_TOKEN,
    name: playerName
  });
}}
>
  Create Game
</button>

        {gameCode && (
          <h2>Game Code: {gameCode}</h2>
        )}

        <hr />

        <input
          placeholder="Enter game code"
          value={inputCode}
          onChange={(e) => setInputCode(e.target.value)}
        />

        <button
  disabled={
    !playerName.trim() ||
    !inputCode.trim()
  }
  onClick={() => {

  resetGameState();

  socket.emit("join_game", {
    code: inputCode,
    token: PLAYER_TOKEN,
    name: playerName
  });
}}
>
          Join Game
        </button>

        <p>{status}</p>

        {!playerName.trim() && (

  <p style={{ color: "red" }}>
    Please enter your name first.
  </p>

)}

        {gameFinished && winnerData && (

  <div style={{
    border: "3px solid green",
    padding: 20,
    marginTop: 20
  }}>

    <h1>GAME FINISHED</h1>

    <h2>Final Scores</h2>

<div>

  {Object.entries(
    winnerData.scores
  ).map(([playerId, score]) => (

    <p key={playerId}>

      <b>
        {getPlayerLabel(playerId)}
      </b>

      : {score}

    </p>
  ))}

</div>

<h2>Winners</h2>

<div>

  {winnerData.winners.map((playerId) => (

    <p key={playerId}>

      <b>
        {getPlayerLabel(playerId)}
      </b>

      🎉

    </p>
  ))}

</div>

<h2>Loser</h2>

{winnerData.loser && (

  <p>

    <b>
      {getPlayerLabel(
        winnerData.loser
      )}
    </b>

    ❌

  </p>

)}

  </div>
)}

        {/* DISCUSSION VOTE */}
        {discussionPhase && (

          <div style={{
            border: "2px solid black",
            padding: 20,
            marginTop: 20
          }}>

            <h3>Do you want to discuss?</h3>

            <button
              onClick={() =>
                socket.emit("discussion_vote", {
                  code: inputCode,
                  answer: "YES"
                })
              }
            >
              YES
            </button>

            <button
              onClick={() =>
                socket.emit("discussion_vote", {
                  code: inputCode,
                  answer: "NO"
                })
              }
            >
              NO
            </button>

          </div>
        )}

        <p>{discussionStatus}</p>

        {/* DISCUSSION CHAT */}
        {discussionOpen && (

          <div style={{
            border: "2px solid blue",
            padding: 20,
            marginTop: 20
          }}>

            <h3>Discussion Chat</h3>

            <div style={{
              height: 200,
              overflowY: "scroll",
              border: "1px solid gray",
              marginBottom: 10,
              padding: 10
            }}>

              {chatMessages.map((msg) => (

                <p key={msg.id}>
                  <b>{msg.playerId}</b>: {msg.message}
                </p>

              ))}

            </div>

            <input
              value={chatInput}
              onChange={(e) =>
                setChatInput(e.target.value)
              }
              placeholder="Write message..."
            />

            <button
              onClick={() => {

                socket.emit("chat_message", {
                  code: inputCode,
                  message: chatInput
                });

                setChatInput("");
              }}
            >
              Send
            </button>

            <button
              onClick={() =>
                socket.emit(
                  "stop_discussion",
                  inputCode
                )
              }
            >
              STOP DISCUSSION
            </button>

          </div>
        )}

        {/* GAMEPLAY UI */}
        {gameStarted && !gameFinished && (

          <div>

            <hr />

            <button
              disabled={!inputCode}
              onClick={() =>
                socket.emit("make_choice", {
                  code: inputCode,
                  choice: "RED"
                })
              }
            >
              RED
            </button>

            <button
              disabled={!inputCode}
              onClick={() =>
                socket.emit("make_choice", {
                  code: inputCode,
                  choice: "BLUE"
                })
              }
            >
              BLUE
            </button>

            <div style={{ marginTop: 20 }}>

              <button
                style={{
                  backgroundColor: "red",
                  color: "white",
                  padding: "10px"
                }}
                onClick={() =>
                  socket.emit(
                    "withdraw_game",
                    inputCode
                  )
                }
              >
                Withdraw Game
              </button>

            </div>

          </div>
        )}

        {/* ROUND */}
        {currentRound && (

          <h2>
            Current Round: {currentRound}/10
          </h2>
        )}

        {/* RESULTS */}
{result && (

  <div>

    <h3>
  Round {result.round} Result
</h3>


    <div>

      {Object.entries(
        result.scoreChange
      ).map(([playerId, score]) => (

        <p key={playerId}>

          <b>
            {getPlayerLabel(playerId)}
          </b>

          : {score}

        </p>
      ))}

    </div>

    <p>Total Scores:</p>

    <div>

      {Object.entries(
        result.totalScores
      ).map(([playerId, score]) => (

        <p key={playerId}>

          <b>
            {getPlayerLabel(playerId)}
          </b>

          : {score}

        </p>
      ))}

    </div>

  </div>
)}

      </div>
    )}

  </div>
);
}

export default App;
