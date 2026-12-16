# AI Chess Coach

An educational web application that retrieves a player's recent public games from the Chess.com Published Data API and uses an LLM to provide beginner-friendly review notes.

## Current features

- Look up a Chess.com username without asking for a password.
- Retrieve recent games from the latest available monthly archives.
- Select a game and parse its PGN with `chess.js`.
- Generate a structured coaching review using the OpenAI API.
- Keep the OpenAI API key on the server; it is never sent to the browser.

## Important analysis limitation

This initial version does **not** run Stockfish and does not calculate centipawn loss, best moves, or verified blunders. The LLM receives the recorded move sequence and is instructed to describe candidate learning moments without inventing engine evaluations. Adding a chess engine for position-by-position evaluation is a planned next step. Treat the current feedback as instructional hypotheses, not authoritative engine analysis.

## Requirements

- Node.js 18 or newer
- An OpenAI API key (API billing is separate from a ChatGPT subscription)

## Run locally

1. Clone this repository.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env` and add your key:

   ```bash
   cp .env.example .env
   ```

4. Start the app:

   ```bash
   npm start
   ```

5. Open http://localhost:3000.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | Secret API key used by the server |
| `OPENAI_MODEL` | Optional model name; defaults to `gpt-4o-mini` |
| `PORT` | Optional server port; defaults to `3000` |

Never commit `.env` or expose an API key in frontend code.

## Architecture and trade-offs

The browser communicates with a small Express server. The server calls Chess.com's public read-only API, parses PGN using `chess.js`, and sends a compact move record to the LLM. This keeps credentials server-side and makes the app easy to deploy as one web service. The first version prioritizes a working end-to-end flow over exhaustive analysis.

## Known limitations and next steps

- Only a small number of recent games are loaded from the latest two available archives.
- LLM coaching notes are not verified by a chess engine.
- Add Stockfish analysis and compare evaluations before/after each move.
- Add stronger PGN error handling, automated tests, rate limiting, and caching.
- Add user-selectable analysis depth and a way to export a study plan.

## AI assistance and development notes

AI tools were used to help plan the architecture, explain unfamiliar APIs, draft implementation code, and prepare documentation. The developer should review the implementation, run it, test representative usernames and PGNs, understand the request flow and limitations, and document any changes made during validation. Keep the actual development and testing time breakdown accurate; do not estimate or invent it.

## Data and privacy

The app uses publicly available Chess.com game data and sends the selected PGN to the configured LLM provider for analysis. Do not submit private information in game metadata. Review the relevant provider terms before using this with other people's games.