import express from "express";
import dotenv from "dotenv";
import OpenAI from "openai";
import { Chess } from "chess.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const chessCom = "https://api.chess.com/pub";

async function getJson(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": "AI-Chess-Coach/1.0 (educational project)" }
  });
  if (!response.ok) throw new Error(`Chess.com returned HTTP ${response.status}`);
  return response.json();
}

app.get("/api/player/:username", async (req, res) => {
  try {
    const username = String(req.params.username || "").trim().toLowerCase();
    if (!/^[a-z0-9_-]{2,30}$/.test(username)) {
      return res.status(400).json({ error: "Enter a valid Chess.com username." });
    }
    const [profile, stats, archives] = await Promise.all([
      getJson(`${chessCom}/player/${encodeURIComponent(username)}`),
      getJson(`${chessCom}/player/${encodeURIComponent(username)}/stats`).catch(() => null),
      getJson(`${chessCom}/player/${encodeURIComponent(username)}/games/archives`)
    ]);
    const recentArchiveUrls = (archives.archives || []).slice(-2).reverse();
    const archiveResults = await Promise.all(recentArchiveUrls.map(getJson));
    const games = archiveResults.flatMap(a => a.games || [])
      .sort((a, b) => (b.end_time || 0) - (a.end_time || 0))
      .slice(0, 15)
      .map((g, i) => ({
        id: `${g.url || "game"}-${i}`,
        url: g.url,
        pgn: g.pgn,
        endTime: g.end_time,
        timeClass: g.time_class,
        result: g.white?.username?.toLowerCase() === username ? g.white.result : g.black?.result,
        color: g.white?.username?.toLowerCase() === username ? "White" : "Black",
        opponent: g.white?.username?.toLowerCase() === username ? g.black?.username : g.white?.username,
        white: g.white?.username,
        black: g.black?.username
      }));
    res.json({
      player: { username: profile.username, name: profile.name, avatar: profile.avatar, url: profile.url },
      stats,
      games
    });
  } catch (error) {
    res.status(502).json({ error: error.message || "Could not retrieve Chess.com data." });
  }
});

function summarizePgn(pgn) {
  const game = new Chess();
  game.loadPgn(pgn);
  const history = game.history({ verbose: true });
  const replay = new Chess();
  const moves = [];
  for (let i = 0; i < history.length; i++) {
    const move = history[i];
    const before = replay.fen();
    replay.move(move);
    moves.push({
      ply: i + 1,
      moveNumber: Math.ceil((i + 1) / 2),
      side: i % 2 === 0 ? "White" : "Black",
      san: move.san,
      from: move.from,
      to: move.to,
      fenBefore: before,
      fenAfter: replay.fen(),
      flags: move.flags
    });
  }
  return { headers: game.header(), moves, finalFen: replay.fen() };
}

app.post("/api/analyze", async (req, res) => {
  try {
    const { pgn, username } = req.body || {};
    if (typeof pgn !== "string" || pgn.length < 20 || pgn.length > 100000) {
      return res.status(400).json({ error: "A valid game PGN is required." });
    }
    const game = summarizePgn(pgn);
    if (!game.moves.length) return res.status(400).json({ error: "No moves were found in this PGN." });

    if (!process.env.OPENAI_API_KEY) {
      return res.status(503).json({
        error: "AI analysis is not configured yet. Add your OpenAI API key to the .env file and restart the app."
      });
    }

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const compactMoves = game.moves.map(m => `${m.moveNumber}${m.side === "White" ? "." : "..."} ${m.san}`).join(" ");
    const prompt = `You are a careful chess tutor. Analyze this completed chess game for the player "${username || "the user"}".
PGN headers: ${JSON.stringify(game.headers)}
Moves in SAN: ${compactMoves}

Important constraints:
- You have NOT been given Stockfish evaluations or engine scores. Do not claim that a move is objectively a blunder, inaccuracy, or best move unless the supplied move record proves it (it does not).
- Identify up to three instructive moments as candidate learning moments, explaining the strategic/tactical idea and what a player should consider.
- Distinguish observable facts from hypotheses. If uncertain, say so.
- Give feedback in beginner-friendly language, avoid invented variations, and do not fabricate exact engine lines.
- Provide: short game overview; up to 3 key moments with move number, played move, why it may deserve review, and a practical question to ask; 2 strengths; 2 improvement priorities; one short training exercise.
Return clear Markdown with headings. Keep it useful and specific.`;

    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.3,
      messages: [
        { role: "system", content: "You are a precise, honest chess coach. Never invent engine evaluations." },
        { role: "user", content: prompt }
      ]
    });
    res.json({
      analysis: completion.choices[0]?.message?.content || "No analysis was returned.",
      moveCount: game.moves.length,
      headers: game.headers,
      moves: game.moves,
      finalFen: game.finalFen,
      note: "This review is LLM-generated instructional guidance, not Stockfish engine evaluation. Candidate moments are not verified blunders."
    });
  } catch (error) {
    res.status(500).json({ error: error.message || "Analysis failed." });
  }
});

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.listen(PORT, () => {
  console.log(`AI Chess Coach running at http://localhost:${PORT}`);
});