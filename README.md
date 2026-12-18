# AI Chess Coach

An educational web application that retrieves a player's recent public games from the Chess.com Published Data API and turns a selected game into an interactive review studio with AI-generated coaching notes.

## Live Demo

**[Launch AI Chess Coach](https://ai-coach-for-assignment.onrender.com)**

## GitHub Repository

https://github.com/Rishi-2108/AI-Coach-For-Assignment

## Features

- Look up a Chess.com username without asking for a password.
- Retrieve recent games from the latest available monthly archives.
- View a performance overview for loaded games (games, wins, draws, and win rate).
- Replay the selected game on an interactive chessboard and navigate move by move.
- Jump to any move from the move list; the last move is highlighted on the board.
- Generate beginner-friendly coaching feedback with the OpenAI API.
- See recorded-game facts such as move count, captures, and promotions.
- Keep the OpenAI API key on the server; it is never sent to the browser.

## Important Analysis Limitations

This version does **not** run Stockfish and does not calculate centipawn loss, best moves, accuracy scores, or verified blunders.

The LLM receives the recorded move sequence and is instructed to describe candidate learning moments without inventing engine evaluations.

The performance overview is calculated from the small set of recent games returned by Chess.com; it is not a rating or long-term performance metric.

Treat AI feedback as instructional hypotheses, not authoritative engine analysis.

## Requirements

- Node.js 18 or newer
- An OpenAI API key (API billing is separate from a ChatGPT subscription)

## Run Locally

1. Clone this repository.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env` and add your API key:

   ```bash
   cp .env.example .env
   ```

4. Start the application:

   ```bash
   npm start
   ```

5. Open http://localhost:3000.

## Environment Variables

| Variable | Purpose |
|---|---|
| `OPENAI_API_KEY` | Secret API key used by the server |
| `OPENAI_MODEL` | Optional model name; defaults to `gpt-4o-mini` |
| `PORT` | Optional port; defaults to `3000` |

Never commit `.env` or expose an API key in frontend code.

## Architecture and Trade-offs

The browser communicates with a small Express server.

The server:
- Calls Chess.com's public read-only API.
- Parses PGN using `chess.js`.
- Replays moves to produce FEN positions.
- Sends a compact move record to the LLM.
- Returns the move list and FEN snapshots to the browser.

The OpenAI API key remains server-side.

The project is intentionally a single Node.js web service to keep deployment simple. The interface uses a lightweight custom board renderer rather than a full chessboard dependency.

## Known Limitations and Next Steps

- Only a small number of recent games are loaded from the latest two available archives.
- LLM coaching notes are not verified by a chess engine.
- The board renderer currently assumes a standard starting position.
- Add Stockfish analysis and compare evaluations before and after each move before showing engine-based accuracy or mistake labels.
- Add automated tests, rate limiting, caching, and an exportable study plan.
- Add persistent player history and longer-term performance trends.

## AI Assistance and Development Notes

AI tools were used to help plan the architecture, explain unfamiliar APIs, draft implementation code, and prepare documentation.

The developer should review the implementation, run it, test representative usernames and PGNs, understand the request flow and limitations, and document the actual changes and testing performed.

Keep the actual development and testing time breakdown accurate; do not estimate or invent it.

## Data and Privacy

The app uses publicly available Chess.com game data and sends the selected PGN to the configured LLM provider for analysis.

Do not submit private information in game metadata. Review the relevant provider terms before using this with other people's games.
