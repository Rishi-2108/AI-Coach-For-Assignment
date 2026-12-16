const form = document.querySelector("#player-form");
const statusBox = document.querySelector("#status");
const playerSection = document.querySelector("#player-section");
const analysisSection = document.querySelector("#analysis-section");
const gamesBox = document.querySelector("#games");
const analysisBox = document.querySelector("#analysis");
let currentUsername = "";

function setStatus(message, type = "") {
  statusBox.className = `status ${type}`;
  statusBox.textContent = message;
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[ch]);
}
function formatDate(seconds) {
  if (!seconds) return "Date unavailable";
  return new Date(seconds * 1000).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}
function resultLabel(result) {
  if (result === "win") return "Win";
  if (result === "checkmated" || result === "resigned" || result === "timeout" || result === "lose") return "Loss";
  if (result === "agreed" || result === "stalemate" || result === "repetition" || result === "insufficient" || result === "50move") return "Draw";
  return result || "Finished";
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  currentUsername = document.querySelector("#username").value.trim();
  if (!currentUsername) return;
  playerSection.classList.add("hidden");
  analysisSection.classList.add("hidden");
  setStatus("Finding recent public games…");
  try {
    const response = await fetch(`/api/player/${encodeURIComponent(currentUsername)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load player.");
    document.querySelector("#player-title").textContent = `Recent games for ${data.player.username}`;
    document.querySelector("#game-count").textContent = `${data.games.length} games`;
    gamesBox.innerHTML = "";
    if (!data.games.length) {
      setStatus("No recent games were found in the latest available monthly archives.", "error");
      return;
    }
    data.games.forEach((game, index) => {
      const card = document.createElement("article");
      card.className = "game-card";
      card.innerHTML = `
        <div class="game-meta"><span>${escapeHtml(game.timeClass || "Chess")} · ${formatDate(game.endTime)}</span><span class="pill">${escapeHtml(game.color)}</span></div>
        <h3>vs. ${escapeHtml(game.opponent || "Opponent")}</h3>
        <div class="game-bottom"><span class="result">${escapeHtml(resultLabel(game.result))}</span><button class="review-button" type="button">Review game →</button></div>`;
      card.querySelector("button").addEventListener("click", () => reviewGame(game));
      gamesBox.append(card);
    });
    playerSection.classList.remove("hidden");
    setStatus("Games loaded. Choose one to start your review.", "success");
  } catch (error) {
    setStatus(error.message, "error");
  }
});

async function reviewGame(game) {
  analysisSection.classList.remove("hidden");
  analysisBox.textContent = "Reviewing the game…";
  document.querySelector("#analysis-note").textContent = "";
  analysisSection.scrollIntoView({ behavior: "smooth", block: "start" });
  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pgn: game.pgn, username: currentUsername })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Review failed.");
    document.querySelector("#analysis-note").textContent = `${data.note} Reviewed ${data.moveCount} half-moves.`;
    analysisBox.innerHTML = markdownToSafeHtml(data.analysis);
  } catch (error) {
    analysisBox.textContent = error.message;
  }
}

// Small safe Markdown renderer for headings, lists, and paragraphs returned by the model.
function markdownToSafeHtml(markdown) {
  const lines = escapeHtml(markdown).split("\n");
  let html = "";
  let inList = false;
  for (const line of lines) {
    if (/^###? /.test(line)) {
      if (inList) { html += "</ul>"; inList = false; }
      const level = line.startsWith("###") ? 3 : 2;
      html += `<h${level}>${line.replace(/^###? /, "")}</h${level}>`;
    } else if (/^[-*] /.test(line)) {
      if (!inList) { html += "<ul>"; inList = true; }
      html += `<li>${line.replace(/^[-*] /, "")}</li>`;
    } else if (!line.trim()) {
      if (inList) { html += "</ul>"; inList = false; }
    } else {
      if (inList) { html += "</ul>"; inList = false; }
      html += `<p>${line}</p>`;
    }
  }
  if (inList) html += "</ul>";
  return html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
}