const boardElement = document.querySelector("#board");
const turnLabel = document.querySelector("#turn-label");
const statusLabel = document.querySelector("#status-label");
const coachLabel = document.querySelector("#coach-label");
const boardMeta = document.querySelector("#board-meta");
const hintOutput = document.querySelector("#hint-output");
const openingLabel = document.querySelector("#opening-label");
const moveList = document.querySelector("#move-list");
const engineIndicator = document.querySelector("#engine-indicator");
const sideSelect = document.querySelector("#side-select");
const levelSelect = document.querySelector("#level-select");
const newGameButton = document.querySelector("#new-game");
const undoButton = document.querySelector("#undo-move");
const hintButton = document.querySelector("#hint-button");
const flipBoardButton = document.querySelector("#flip-board");

const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
const ranks = ["8", "7", "6", "5", "4", "3", "2", "1"];
const pieceGlyphs = {
  wp: "\u2659",
  wn: "\u2658",
  wb: "\u2657",
  wr: "\u2656",
  wq: "\u2655",
  wk: "\u2654",
  bp: "\u265F",
  bn: "\u265E",
  bb: "\u265D",
  br: "\u265C",
  bq: "\u265B",
  bk: "\u265A",
};

const levels = {
  beginner: { label: "Beginner", skill: 0, moveTime: 160, note: "Learns patterns slowly" },
  casual: { label: "Casual", skill: 4, moveTime: 260, note: "Punishes hanging pieces" },
  club: { label: "Club", skill: 8, moveTime: 480, note: "Solid tactical practice" },
  advanced: { label: "Advanced", skill: 12, moveTime: 900, note: "Feels like a serious sparring game" },
  expert: { label: "Expert", skill: 16, moveTime: 1400, note: "Calculates tactical shots quickly" },
  master: { label: "Master", skill: 20, moveTime: 2200, note: "Strongest setting in this app" },
};

const coachProfile = { skill: 20, moveTime: 1800, depth: 14 };

const state = {
  chess: new Chess(),
  playerColor: "w",
  boardPerspective: "w",
  selectedSquare: null,
  legalTargets: [],
  hintMove: null,
  engine: null,
  engineBootPromise: null,
  engineReady: false,
  engineBusy: false,
  currentSearch: null,
  hintText: "Your engine coach will suggest a move and evaluation here.",
  engineError: "",
};

const stockfishCdn =
  "https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js";

function squareColor(square) {
  const fileIndex = files.indexOf(square[0]);
  const rankValue = Number(square[1]);
  return (fileIndex + rankValue) % 2 === 0 ? "dark" : "light";
}

function getBoardOrder() {
  const viewRanks = state.boardPerspective === "w" ? ranks : [...ranks].reverse();
  const viewFiles = state.boardPerspective === "w" ? files : [...files].reverse();
  const squares = [];

  viewRanks.forEach((rank) => {
    viewFiles.forEach((file) => {
      squares.push(`${file}${rank}`);
    });
  });

  return squares;
}

function createBoard() {
  boardElement.innerHTML = "";
  const orderedSquares = getBoardOrder();

  orderedSquares.forEach((square, index) => {
    const button = document.createElement("button");
    const fileIndex = index % 8;
    const rankIndex = Math.floor(index / 8);
    const isBottomEdge = rankIndex === 7;
    const isLeftEdge = fileIndex === 0;

    button.type = "button";
    button.className = `square ${squareColor(square)}`;
    button.dataset.square = square;
    button.setAttribute("aria-label", square);

    if (isBottomEdge) {
      const fileLabel = document.createElement("span");
      fileLabel.className = `coord file ${
        squareColor(square) === "dark" ? "light-text" : "dark-text"
      }`;
      fileLabel.textContent = square[0];
      button.append(fileLabel);
    }

    if (isLeftEdge) {
      const rankLabel = document.createElement("span");
      rankLabel.className = `coord rank ${
        squareColor(square) === "dark" ? "light-text" : "dark-text"
      }`;
      rankLabel.textContent = square[1];
      button.append(rankLabel);
    }

    boardElement.append(button);
  });
}

function resetSelections() {
  state.selectedSquare = null;
  state.legalTargets = [];
}

function formatUciMove(uciMove, fen) {
  if (!uciMove || uciMove === "(none)") {
    return "No move found";
  }

  const preview = new Chess(fen);
  const move = preview.move({
    from: uciMove.slice(0, 2),
    to: uciMove.slice(2, 4),
    promotion: uciMove[4] || "q",
  });

  return move ? move.san : uciMove;
}

function formatScore(score) {
  if (!score) {
    return "Eval unavailable";
  }

  if (score.type === "mate") {
    return `Mate in ${Math.abs(score.value)}`;
  }

  const value = (score.value / 100).toFixed(1);
  return value.startsWith("-") ? value : `+${value}`;
}

function parseEngineLine(line) {
  if (!state.currentSearch || !line.startsWith("info")) {
    return;
  }

  const scoreMatch = line.match(/score (cp|mate) (-?\d+)/);
  if (scoreMatch) {
    state.currentSearch.score = {
      type: scoreMatch[1],
      value: Number(scoreMatch[2]),
    };
  }

  const pvIndex = line.indexOf(" pv ");
  if (pvIndex >= 0) {
    state.currentSearch.pv = line.slice(pvIndex + 4).trim().split(/\s+/);
  }
}

function updateEngineIndicator() {
  if (state.engineError) {
    engineIndicator.textContent = "Engine error";
    return;
  }

  if (!state.engineReady) {
    engineIndicator.textContent = "Engine booting";
    return;
  }

  if (state.engineBusy) {
    engineIndicator.textContent = "Engine thinking";
    return;
  }

  engineIndicator.textContent = "Engine ready";
}

function setCoachMessage(message) {
  state.hintText = message;
  hintOutput.textContent = message;
}

function attachEngineHandlers(worker) {
  worker.onmessage = (event) => {
    const line = typeof event.data === "string" ? event.data : "";
    if (!line) {
      return;
    }

    if (line === "uciok" || line === "readyok") {
      state.engineReady = true;
      updateEngineIndicator();
      render();
      return;
    }

    parseEngineLine(line);

    if (!line.startsWith("bestmove") || !state.currentSearch) {
      return;
    }

    const bestMove = line.split(/\s+/)[1];
    const result = {
      bestMove,
      score: state.currentSearch.score,
      pv: state.currentSearch.pv,
    };
    const activeSearch = state.currentSearch;

    state.currentSearch = null;
    state.engineBusy = false;
    updateEngineIndicator();
    activeSearch.resolve(result);
    render();
  };

  worker.onerror = () => {
    state.engineError = "Stockfish could not start in this browser.";
    state.engineBusy = false;
    updateEngineIndicator();
    render();
  };
}

function ensureEngine() {
  if (state.engine) {
    return Promise.resolve(state.engine);
  }

  if (state.engineBootPromise) {
    return state.engineBootPromise;
  }

  state.engineBootPromise = fetch(stockfishCdn)
    .then((response) => response.text())
    .then((code) => {
      const workerUrl = URL.createObjectURL(
        new Blob([code], { type: "text/javascript" })
      );
      state.engine = new Worker(workerUrl);
      attachEngineHandlers(state.engine);
      state.engine.postMessage("uci");
      state.engine.postMessage("isready");
      state.engineBootPromise = null;
      return state.engine;
    })
    .catch(() => {
      state.engineError = "Stockfish could not start in this browser.";
      state.engineBootPromise = null;
      updateEngineIndicator();
      render();
    });

  return state.engineBootPromise;
}

function restartEngine() {
  if (state.engine) {
    state.engine.terminate();
  }

  state.engine = null;
  state.engineBootPromise = null;
  state.engineReady = false;
  state.engineBusy = false;
  state.currentSearch = null;
  state.engineError = "";
  return ensureEngine();
}

async function runEngineSearch(config) {
  await ensureEngine();

  if (state.engineError) {
    return Promise.resolve({ bestMove: "(none)", score: null, pv: [] });
  }

  state.engineBusy = true;
  updateEngineIndicator();
  render();

  return new Promise((resolve) => {
    state.currentSearch = {
      resolve,
      score: null,
      pv: [],
    };

    state.engine.postMessage("setoption name Skill Level value " + config.skill);
    state.engine.postMessage("position fen " + config.fen);
    if (config.depth) {
      state.engine.postMessage("go depth " + config.depth);
    } else {
      state.engine.postMessage("go movetime " + config.moveTime);
    }
  });
}

function getLegalTargets(square) {
  return state.chess.moves({ square, verbose: true }).map((move) => move.to);
}

function makeMove(from, to) {
  const move = state.chess.move({
    from,
    to,
    promotion: "q",
  });

  if (!move) {
    return false;
  }

  resetSelections();
  state.hintMove = null;
  setCoachMessage("Coach line cleared. Ask for another hint whenever you want.");
  render();
  maybeTriggerEngineMove();
  return true;
}

async function maybeTriggerEngineMove() {
  if (state.chess.game_over()) {
    render();
    return;
  }

  if (state.chess.turn() === state.playerColor) {
    render();
    return;
  }

  const level = levels[levelSelect.value];
  const expectedFen = state.chess.fen();
  const result = await runEngineSearch({
    fen: expectedFen,
    skill: level.skill,
    moveTime: level.moveTime,
  });

  if (state.chess.fen() !== expectedFen || result.bestMove === "(none)") {
    return;
  }

  state.chess.move({
    from: result.bestMove.slice(0, 2),
    to: result.bestMove.slice(2, 4),
    promotion: result.bestMove[4] || "q",
  });

  const engineLine = result.pv.length
    ? `Engine line: ${result.pv.slice(0, 4).join(" ")}`
    : "Engine move played.";
  setCoachMessage(`${formatUciMove(result.bestMove, expectedFen)}. ${engineLine}`);
  render();
}

async function requestHint() {
  if (state.engineBusy || state.chess.game_over() || state.chess.turn() !== state.playerColor) {
    return;
  }

  const expectedFen = state.chess.fen();
  coachLabel.textContent = "Coach is calculating";
  setCoachMessage("Coach is calculating a strong move for this position...");

  const result = await runEngineSearch({
    fen: expectedFen,
    skill: coachProfile.skill,
    moveTime: coachProfile.moveTime,
    depth: coachProfile.depth,
  });

  if (state.chess.fen() !== expectedFen || result.bestMove === "(none)") {
    return;
  }

  state.hintMove = result.bestMove;
  const principalLine = result.pv.length ? result.pv.slice(0, 4).join(" ") : "No line found";
  setCoachMessage(
    `Coach likes ${formatUciMove(result.bestMove, expectedFen)} (${formatScore(
      result.score
    )}). Line: ${principalLine}`
  );
  render();
}

function getLastMoveSquares() {
  const history = state.chess.history({ verbose: true });
  if (!history.length) {
    return [];
  }

  const lastMove = history[history.length - 1];
  return [lastMove.from, lastMove.to];
}

function renderMoveList() {
  const history = state.chess.history();
  moveList.innerHTML = "";

  if (!history.length) {
    const empty = document.createElement("li");
    empty.className = "move-row";
    empty.innerHTML =
      '<span class="move-number">-</span><span>Waiting for the first move</span><span></span>';
    moveList.append(empty);
    openingLabel.textContent = "Opening still forming";
    return;
  }

  for (let index = 0; index < history.length; index += 2) {
    const row = document.createElement("li");
    row.className = "move-row";
    const moveNumber = Math.floor(index / 2) + 1;
    const whiteMove = history[index] || "";
    const blackMove = history[index + 1] || "";

    row.innerHTML = `
      <span class="move-number">${moveNumber}.</span>
      <span>${whiteMove}</span>
      <span>${blackMove}</span>
    `;
    moveList.append(row);
  }

  const latest = history.slice(0, 4).join(" ");
  openingLabel.textContent = latest || "Opening still forming";
}

function renderBoard() {
  createBoard();
  const lastMoveSquares = getLastMoveSquares();
  const hintFrom = state.hintMove ? state.hintMove.slice(0, 2) : "";
  const hintTo = state.hintMove ? state.hintMove.slice(2, 4) : "";

  Array.from(boardElement.children).forEach((squareButton) => {
    const square = squareButton.dataset.square;
    const piece = state.chess.get(square);

    if (piece) {
      const pieceSpan = document.createElement("span");
      pieceSpan.className = `piece ${piece.color === "w" ? "white" : "black"}`;
      pieceSpan.textContent = pieceGlyphs[`${piece.color}${piece.type}`];
      squareButton.append(pieceSpan);
    }

    if (square === state.selectedSquare) {
      squareButton.classList.add("selected");
    }

    if (state.legalTargets.includes(square)) {
      if (state.chess.get(square)) {
        squareButton.classList.add("capture-target");
      } else {
        squareButton.classList.add("move-target");
      }
    }

    if (lastMoveSquares.includes(square)) {
      squareButton.classList.add("last-move");
    }

    if (square === hintFrom) {
      squareButton.classList.add("hint-from");
    }

    if (square === hintTo) {
      squareButton.classList.add("hint-to");
    }

    const playerTurn = state.chess.turn() === state.playerColor;
    squareButton.disabled = state.engineBusy || !playerTurn;
  });
}

function describeResult() {
  if (state.chess.in_checkmate()) {
    return state.chess.turn() === state.playerColor
      ? "Checkmate. Engine wins."
      : "Checkmate. You win.";
  }

  if (state.chess.in_stalemate()) {
    return "Draw by stalemate.";
  }

  if (state.chess.in_threefold_repetition()) {
    return "Draw by repetition.";
  }

  if (state.chess.insufficient_material()) {
    return "Draw by insufficient material.";
  }

  if (state.chess.in_draw()) {
    return "Draw.";
  }

  if (state.engineBusy) {
    return "Engine is thinking...";
  }

  if (state.chess.turn() === state.playerColor) {
    return state.chess.in_check() ? "Your king is in check." : "Your move.";
  }

  return state.chess.in_check() ? "Engine king is in check." : "Engine to move.";
}

function render() {
  renderBoard();
  renderMoveList();
  updateEngineIndicator();

  const turnText = state.chess.turn() === "w" ? "White" : "Black";
  const level = levels[levelSelect.value];

  turnLabel.textContent = `${turnText} to move`;
  statusLabel.textContent = describeResult();
  coachLabel.textContent = `${level.label}: ${level.note}`;
  boardMeta.textContent =
    state.playerColor === "w"
      ? "You are playing White. Tap a piece, then tap a target square."
      : "You are playing Black. The board flips to your side automatically.";
  hintOutput.textContent = state.hintText;
  undoButton.disabled = state.engineBusy || state.chess.history().length === 0;
  hintButton.disabled =
    state.engineBusy || state.chess.turn() !== state.playerColor || state.chess.game_over();
}

function startNewGame() {
  state.chess = new Chess();
  state.playerColor = sideSelect.value;
  state.boardPerspective = sideSelect.value;
  resetSelections();
  state.hintMove = null;
  setCoachMessage("Fresh board loaded. Build a position, then ask for a hint.");
  restartEngine().finally(() => {
    render();

    if (state.playerColor === "b") {
      maybeTriggerEngineMove();
    }
  });
}

function handleSquarePress(square) {
  if (state.engineBusy || state.chess.game_over() || state.chess.turn() !== state.playerColor) {
    return;
  }

  const piece = state.chess.get(square);
  const isOwnPiece = piece && piece.color === state.playerColor;

  if (state.selectedSquare && state.legalTargets.includes(square)) {
    makeMove(state.selectedSquare, square);
    return;
  }

  if (isOwnPiece) {
    state.selectedSquare = square;
    state.legalTargets = getLegalTargets(square);
    render();
    return;
  }

  resetSelections();
  render();
}

function undoMove() {
  if (state.engineBusy) {
    return;
  }

  if (state.chess.turn() === state.playerColor && state.chess.history().length >= 2) {
    state.chess.undo();
    state.chess.undo();
  } else if (state.chess.history().length >= 1) {
    state.chess.undo();
  }

  resetSelections();
  state.hintMove = null;
  setCoachMessage("Move undone. You can request a fresh engine hint now.");
  render();
}

boardElement.addEventListener("click", (event) => {
  const target = event.target.closest(".square");
  if (!target) {
    return;
  }

  handleSquarePress(target.dataset.square);
});

newGameButton.addEventListener("click", startNewGame);
undoButton.addEventListener("click", undoMove);
hintButton.addEventListener("click", requestHint);

sideSelect.addEventListener("change", startNewGame);
levelSelect.addEventListener("change", () => {
  setCoachMessage(`Difficulty changed to ${levels[levelSelect.value].label}.`);
  render();
});

flipBoardButton.addEventListener("click", () => {
  state.boardPerspective = state.boardPerspective === "w" ? "b" : "w";
  render();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {
      // Ignore service worker failures in unsupported environments.
    });
  });
}

render();
startNewGame();
