const form = document.querySelector("#player-form");
const statusBox = document.querySelector("#status");
const dashboard = document.querySelector("#dashboard");
const playerSection = document.querySelector("#player-section");
const analysisSection = document.querySelector("#analysis-section");
const gamesBox = document.querySelector("#games");
const analysisBox = document.querySelector("#analysis");
let currentUsername = "";
let currentMoves = [];
let currentPly = 0;
let selectedGame = null;

const pieces = {
  wk:"♔", wq:"♕", wr:"♖", wb:"♗", wn:"♘", wp:"♙",
  bk:"♚", bq:"♛", br:"♜", bb:"♝", bn:"♞", bp:"♟"
};

function setStatus(message, type = "") {
  statusBox.className = `status ${type}`;
  statusBox.textContent = message;
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;"
  })[ch]);
}
function formatDate(seconds) {
  if (!seconds) return "Date unavailable";
  return new Date(seconds * 1000).toLocaleDateString(undefined, {year:"numeric",month:"short",day:"numeric"});
}
function resultLabel(result) {
  if (result === "win") return "Win";
  if (["checkmated","resigned","timeout","lose","abandoned","kingofthehill"].includes(result)) return "Loss";
  if (["agreed","stalemate","repetition","insufficient","50move","timevsinsufficient"].includes(result)) return "Draw";
  return result || "Finished";
}
function resultClass(result) {
  const label = resultLabel(result).toLowerCase();
  return label === "win" ? "win" : label === "loss" ? "loss" : "draw";
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  currentUsername = document.querySelector("#username").value.trim();
  if (!currentUsername) return;
  dashboard.classList.add("hidden");
  playerSection.classList.add("hidden");
  analysisSection.classList.add("hidden");
  setStatus("Finding recent public games…");
  try {
    const response = await fetch(`/api/player/${encodeURIComponent(currentUsername)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load player.");
    document.querySelector("#player-title").textContent = `@${data.player.username}`;
    document.querySelector("#game-count").textContent = `${data.games.length} recent games`;
    renderStats(data.games);
    gamesBox.innerHTML = "";
    if (!data.games.length) {
      setStatus("No recent games were found in the latest available monthly archives.", "error");
      return;
    }
    data.games.forEach(game => {
      const card = document.createElement("article");
      card.className = "game-card";
      const label = resultLabel(game.result);
      card.innerHTML = `
        <div class="game-meta"><span>${escapeHtml(game.timeClass || "Chess")} · ${formatDate(game.endTime)}</span><span class="pill ${resultClass(game.result)}">${escapeHtml(label)}</span></div>
        <h3>vs. ${escapeHtml(game.opponent || "Opponent")}</h3>
        <div class="game-details"><span>Played as ${escapeHtml(game.color)}</span><span>♟ ${escapeHtml(game.white || "White")} · ♟ ${escapeHtml(game.black || "Black")}</span></div>
        <div class="game-bottom"><a href="${escapeHtml(game.url || "#")}" target="_blank" rel="noopener noreferrer">Chess.com game ↗</a><button class="review-button" type="button">Review with AI →</button></div>`;
      card.querySelector("button").addEventListener("click", () => reviewGame(game));
      gamesBox.append(card);
    });
    dashboard.classList.remove("hidden");
    playerSection.classList.remove("hidden");
    setStatus("Games loaded. Choose one to open the analysis studio.", "success");
  } catch (error) {
    setStatus(error.message, "error");
  }
});

function renderStats(games) {
  const wins = games.filter(g => resultLabel(g.result) === "Win").length;
  const draws = games.filter(g => resultLabel(g.result) === "Draw").length;
  const losses = games.filter(g => resultLabel(g.result) === "Loss").length;
  const decided = wins + draws + losses;
  const winRate = decided ? Math.round(wins / decided * 100) : 0;
  const stats = [
    ["Games loaded", games.length, "Recent public games"],
    ["Wins", wins, "In this sample"],
    ["Draws", draws, "In this sample"],
    ["Win rate", `${winRate}%`, "Wins ÷ decided games"]
  ];
  document.querySelector("#stats-grid").innerHTML = stats.map(([label,value,note]) =>
    `<article class="stat-card"><span>${label}</span><strong>${value}</strong><small>${note}</small></article>`
  ).join("");
  const safeTotal = decided || 1;
  const winPct = Math.round(wins / safeTotal * 100);
  const drawPct = Math.round(draws / safeTotal * 100);
  const lossPct = Math.max(0, 100 - winPct - drawPct);
  document.querySelector("#outcome-caption").textContent = `${decided} decisive results`;
  document.querySelector("#outcome-chart").innerHTML = `
    <div class="bar-segment win-segment" style="width:${winPct}%"></div>
    <div class="bar-segment draw-segment" style="width:${drawPct}%"></div>
    <div class="bar-segment loss-segment" style="width:${lossPct}%"></div>`;
}

async function reviewGame(game) {
  selectedGame = game;
  analysisSection.classList.remove("hidden");
  analysisBox.innerHTML = '<div class="loading-state"><span class="spinner"></span> Reviewing the game with your AI coach…</div>';
  document.querySelector("#analysis-note").textContent = "Generating coaching notes";
  document.querySelector("#review-title").textContent = `vs. ${game.opponent || "Opponent"}`;
  document.querySelector("#highlights").innerHTML = "";
  document.querySelector("#move-list").innerHTML = "";
  document.querySelector("#chessboard").innerHTML = "";
  analysisSection.scrollIntoView({behavior:"smooth",block:"start"});
  try {
    const response = await fetch("/api/analyze", {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({pgn:game.pgn,username:currentUsername})
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Review failed.");
    currentMoves = data.moves || [];
    currentPly = 0;
    document.querySelector("#analysis-note").textContent = `LLM coaching · ${data.moveCount} half-moves · not engine-verified`;
    analysisBox.innerHTML = markdownToSafeHtml(data.analysis);
    renderMoveList();
    renderPosition();
    renderHighlights(currentMoves);
  } catch (error) {
    analysisBox.textContent = error.message;
    document.querySelector("#analysis-note").textContent = "Review could not be completed";
  }
}

function renderPosition() {
  const board = document.querySelector("#chessboard");
  if (!currentMoves.length && !selectedGame) return;
  const fen = currentPly === 0 ? "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1" : currentMoves[currentPly - 1].fenAfter;
  const ranks = fen.split(" ")[0].split("/");
  const lastMove = currentPly ? currentMoves[currentPly - 1] : null;
  const squares = [];
  for (let r = 0; r < 8; r++) {
    let fileIndex = 0;
    for (const char of ranks[r]) {
      if (/\d/.test(char)) {
        fileIndex += Number(char);
      } else {
        const color = char === char.toUpperCase() ? "w" : "b";
        const key = color + char.toLowerCase();
        squares.push({r,fileIndex,piece:pieces[key] || "",color});
        fileIndex++;
      }
    }
  }
  const squareMap = new Map(squares.map(s => [`${s.r}-${s.fileIndex}`,s]));
  let html = "";
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const sq = squareMap.get(`${r}-${f}`);
      const algebraic = "abcdefgh"[f] + (8-r);
      const isLast = lastMove && (lastMove.from === algebraic || lastMove.to === algebraic);
      const isLight = (r + f) % 2 === 0;
      html += `<div class="square ${isLight ? "light" : "dark"} ${isLast ? "last-move" : ""}" data-square="${algebraic}">${sq ? `<span class="piece ${sq.color === "w" ? "white-piece" : "black-piece"}">${sq.piece}</span>` : ""}${f === 0 ? `<span class="rank-label">${8-r}</span>` : ""}${r === 7 ? `<span class="file-label">${"abcdefgh"[f]}</span>` : ""}</div>`;
    }
  }
  board.innerHTML = html;
  const move = currentPly ? currentMoves[currentPly - 1] : null;
  document.querySelector("#board-caption").textContent = move ? `${move.moveNumber}${move.side === "White" ? "." : "…"} ${move.san}` : "Starting position";
  document.querySelector("#move-counter").textContent = `${currentPly} / ${currentMoves.length}`;
  document.querySelector("#prev-move").disabled = currentPly === 0;
  document.querySelector("#first-move").disabled = currentPly === 0;
  document.querySelector("#next-move").disabled = currentPly === currentMoves.length;
  document.querySelector("#last-move").disabled = currentPly === currentMoves.length;
  document.querySelectorAll(".move-chip").forEach(el => el.classList.toggle("active", Number(el.dataset.ply) === currentPly));
}

function renderMoveList() {
  const list = document.querySelector("#move-list");
  list.innerHTML = "";
  for (let i = 0; i < currentMoves.length; i += 2) {
    const white = currentMoves[i];
    const black = currentMoves[i + 1];
    const row = document.createElement("div");
    row.className = "move-row";
    row.innerHTML = `<span class="move-number">${white.moveNumber}.</span><button class="move-chip" data-ply="${white.ply}" type="button">${escapeHtml(white.san)}</button>${black ? `<button class="move-chip" data-ply="${black.ply}" type="button">${escapeHtml(black.san)}</button>` : '<span class="no-move">—</span>'}`;
    row.querySelectorAll("button").forEach(button => button.addEventListener("click", () => {
      currentPly = Number(button.dataset.ply);
      renderPosition();
    }));
    list.append(row);
  }
}
function renderHighlights(moves) {
  const captures = moves.filter(m => String(m.flags || "").includes("c") || String(m.flags || "").includes("e")).length;
  const promotions = moves.filter(m => String(m.flags || "").includes("p")).length;
  const longest = Math.max(0, ...moves.map(m => m.moveNumber || 0));
  const cards = [
    ["FULL GAME", `${longest} moves`, "Replay the complete recorded game on the board."],
    ["CAPTURES", captures, "Captures are marked from the recorded move list."],
    ["PROMOTIONS", promotions, "Pawn promotions found in the recorded moves."]
  ];
  document.querySelector("#highlights").innerHTML = cards.map(([label,value,note]) =>
    `<article class="highlight-card"><span class="eyebrow">${label}</span><strong>${value}</strong><p>${note}</p></article>`
  ).join("");
}

document.querySelector("#first-move").addEventListener("click", () => {currentPly = 0;renderPosition();});
document.querySelector("#prev-move").addEventListener("click", () => {currentPly = Math.max(0,currentPly-1);renderPosition();});
document.querySelector("#next-move").addEventListener("click", () => {currentPly = Math.min(currentMoves.length,currentPly+1);renderPosition();});
document.querySelector("#last-move").addEventListener("click", () => {currentPly = currentMoves.length;renderPosition();});

// Safe, deliberately small Markdown renderer for model-generated headings, lists and paragraphs.
function markdownToSafeHtml(markdown) {
  const lines = escapeHtml(markdown).split("\n");
  let html = "";
  let inList = false;
  for (const line of lines) {
    if (/^###? /.test(line)) {
      if (inList) {html += "</ul>";inList = false;}
      const level = line.startsWith("###") ? 3 : 2;
      html += `<h${level}>${line.replace(/^###? /,"")}</h${level}>`;
    } else if (/^[-*] /.test(line)) {
      if (!inList) {html += "<ul>";inList = true;}
      html += `<li>${line.replace(/^[-*] /,"")}</li>`;
    } else if (!line.trim()) {
      if (inList) {html += "</ul>";inList = false;}
    } else {
      if (inList) {html += "</ul>";inList = false;}
      html += `<p>${line}</p>`;
    }
  }
  if (inList) html += "</ul>";
  return html.replace(/\*\*(.*?)\*\*/g,"<strong>$1</strong>");
}
