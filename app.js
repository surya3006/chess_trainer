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
const modeSelect = document.querySelector("#mode-select");
const newGameButton = document.querySelector("#new-game");
const undoButton = document.querySelector("#undo-move");
const hintButton = document.querySelector("#hint-button");
const flipBoardButton = document.querySelector("#flip-board");
const evaluationFill = document.querySelector("#evaluation-fill");
const evaluationScore = document.querySelector("#evaluation-score");
const evaluationCopy = document.querySelector("#evaluation-copy");
const bestMoveElement = document.querySelector("#best-move");
const principalLineElement = document.querySelector("#principal-line");

const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
const ranks = ["8", "7", "6", "5", "4", "3", "2", "1"];
const piecePalettes = {
  w: {
    fill: "#fffaf0",
    stroke: "#6e7750",
    accent: "#d7dcc1",
    shadow: "rgba(49, 58, 35, 0.28)",
  },
  b: {
    fill: "#24311d",
    stroke: "#d9e3be",
    accent: "#40503a",
    shadow: "rgba(0, 0, 0, 0.28)",
  },
};

const pieceMarkup = {
  p: (palette) => `
    <circle cx="40" cy="19" r="9" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="2.4" />
    <path d="M26 58c1-12 7-18 14-18s13 6 14 18" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
    <rect x="24" y="58" width="32" height="6" rx="3" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="2.4" />
    <rect x="19" y="64" width="42" height="5" rx="2.5" fill="${palette.accent}" opacity="0.55" />
  `,
  r: (palette) => `
    <path d="M24 18h7v8h6v-8h6v8h6v-8h7v12H24z" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="2.4" stroke-linejoin="round" />
    <path d="M28 30h24l-2 26H30z" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="2.4" stroke-linejoin="round" />
    <rect x="24" y="56" width="32" height="6" rx="3" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="2.4" />
    <rect x="19" y="64" width="42" height="5" rx="2.5" fill="${palette.accent}" opacity="0.55" />
  `,
  n: (palette) => `
    <path d="M29 62h23l2-7c0-6-3-11-8-15l-7-5 4-10c-7 1-14 7-17 15l2 6-5 9c-2 4 0 7 6 7z" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="2.4" stroke-linejoin="round" />
    <path d="M38 26c4 0 7 2 9 5" fill="none" stroke="${palette.stroke}" stroke-width="2.4" stroke-linecap="round" />
    <circle cx="43" cy="31" r="1.9" fill="${palette.stroke}" />
    <rect x="21" y="64" width="42" height="5" rx="2.5" fill="${palette.accent}" opacity="0.55" />
  `,
  b: (palette) => `
    <path d="M40 15c3 0 5 2 5 5 0 2-1 4-3 5l4 4c3 3 5 8 5 13l-3 16H32l-3-16c0-5 2-10 5-13l4-4c-2-1-3-3-3-5 0-3 2-5 5-5z" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="2.4" stroke-linejoin="round" />
    <path d="M35 31l10 10" stroke="${palette.stroke}" stroke-width="2.4" stroke-linecap="round" />
    <rect x="24" y="58" width="32" height="6" rx="3" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="2.4" />
    <rect x="19" y="64" width="42" height="5" rx="2.5" fill="${palette.accent}" opacity="0.55" />
  `,
  q: (palette) => `
    <circle cx="25" cy="18" r="4" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="2.1" />
    <circle cx="40" cy="14" r="4" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="2.1" />
    <circle cx="55" cy="18" r="4" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="2.1" />
    <path d="M24 24l6 10 10-14 10 14 6-10 2 8-6 26H28l-6-26z" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="2.4" stroke-linejoin="round" />
    <rect x="24" y="58" width="32" height="6" rx="3" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="2.4" />
    <rect x="19" y="64" width="42" height="5" rx="2.5" fill="${palette.accent}" opacity="0.55" />
  `,
  k: (palette) => `
    <path d="M40 12v12M34 18h12" stroke="${palette.stroke}" stroke-width="2.6" stroke-linecap="round" />
    <path d="M31 25h18l3 9-4 24H32l-4-24z" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="2.4" stroke-linejoin="round" />
    <path d="M28 34h24" stroke="${palette.stroke}" stroke-width="2.4" stroke-linecap="round" />
    <rect x="24" y="58" width="32" height="6" rx="3" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="2.4" />
    <rect x="19" y="64" width="42" height="5" rx="2.5" fill="${palette.accent}" opacity="0.55" />
  `,
};

function renderPieceSvg(piece) {
  const palette = piecePalettes[piece.color];
  return `
    <svg
      viewBox="0 0 80 80"
      class="piece-svg"
      aria-hidden="true"
      focusable="false"
    >
      <g style="filter: drop-shadow(0 2px 2px ${palette.shadow});">
        ${pieceMarkup[piece.type](palette)}
      </g>
    </svg>
  `;
}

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
  evaluation: null,
  analysisFen: "",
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
    state.evaluation = result.score;
    state.analysisFen = activeSearch.fen;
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
      fen: config.fen,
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
  if (modeSelect.value === "analysis") analyzePosition();
  return true;
}

async function maybeTriggerEngineMove() {
  if (state.chess.game_over()) {
    render();
    return;
  }

  if (modeSelect.value === "analysis" || state.chess.turn() === state.playerColor) {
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

async function analyzePosition() {
  if (state.engineBusy || state.chess.game_over()) return;
  const expectedFen = state.chess.fen();
  const result = await runEngineSearch({ fen: expectedFen, skill: 20, depth: 13 });
  if (state.chess.fen() !== expectedFen || result.bestMove === "(none)") return;
  state.hintMove = result.bestMove;
  setCoachMessage(`Best move: ${formatUciMove(result.bestMove, expectedFen)} (${formatScore(result.score)}).`);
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
      pieceSpan.innerHTML = renderPieceSvg(piece);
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

    const playerTurn = modeSelect.value === "analysis" || state.chess.turn() === state.playerColor;
    squareButton.disabled = state.engineBusy || !playerTurn;
  });
}

function renderEvaluation() {
  const score = state.evaluation;
  if (!score) {
    evaluationFill.style.height = "50%";
    evaluationScore.textContent = "+0.0";
    evaluationCopy.textContent = "Engine evaluation";
    bestMoveElement.textContent = "Waiting for a position";
    principalLineElement.textContent = "The engine will keep this line updated.";
    return;
  }
  let pawns = score.type === "mate" ? (score.value > 0 ? 99 : -99) : score.value / 100;
  if (state.chess.turn() === "b") pawns *= -1;
  const clamped = Math.max(-6, Math.min(6, pawns));
  evaluationFill.style.height = `${50 + clamped / 12 * 100}%`;
  evaluationScore.textContent = score.type === "mate" ? `M${Math.abs(score.value)}` : `${pawns >= 0 ? "+" : ""}${pawns.toFixed(1)}`;
  evaluationCopy.textContent = pawns > 0.3 ? "White has the edge" : pawns < -0.3 ? "Black has the edge" : "Balanced position";
  if (state.hintMove && state.analysisFen === state.chess.fen()) {
    bestMoveElement.textContent = formatUciMove(state.hintMove, state.chess.fen());
    principalLineElement.textContent = "Suggested continuation from the current position";
  }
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
  renderEvaluation();
  updateEngineIndicator();

  const turnText = state.chess.turn() === "w" ? "White" : "Black";
  const level = levels[levelSelect.value];

  turnLabel.textContent = `${turnText} to move`;
  statusLabel.textContent = describeResult();
  coachLabel.textContent = `${level.label}: ${level.note}`;
  boardMeta.textContent = modeSelect.value === "analysis"
    ? "Analysis mode: play either color while the engine suggests the best move."
    : state.playerColor === "w"
      ? "You are playing White. Tap a piece, then tap a target square."
      : "You are playing Black. The board flips to your side automatically.";
  hintOutput.textContent = state.hintText;
  undoButton.disabled = state.engineBusy || state.chess.history().length === 0;
  hintButton.disabled = state.engineBusy || state.chess.game_over() || (modeSelect.value !== "analysis" && state.chess.turn() !== state.playerColor);
}

function startNewGame() {
  state.chess = new Chess();
  state.playerColor = sideSelect.value;
  state.boardPerspective = sideSelect.value;
  resetSelections();
  state.hintMove = null;
  state.evaluation = null;
  state.analysisFen = "";
  setCoachMessage("Fresh board loaded. Build a position, then ask for a hint.");
  restartEngine().finally(() => {
    render();

    if (modeSelect.value === "analysis") {
      analyzePosition();
    } else if (state.playerColor === "b") {
      maybeTriggerEngineMove();
    }
  });
}

function handleSquarePress(square) {
  if (state.engineBusy || state.chess.game_over() || (modeSelect.value !== "analysis" && state.chess.turn() !== state.playerColor)) {
    return;
  }

  const piece = state.chess.get(square);
  const isOwnPiece = piece && (modeSelect.value === "analysis" || piece.color === state.playerColor);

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
modeSelect.addEventListener("change", startNewGame);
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
