# Submission Notes

## Selected Option

**Option B — Applied AI / Generative AI: AI Chess Coach**

The project is an educational web application that retrieves a player's recent public Chess.com games and provides beginner-friendly coaching feedback for a selected game.

## What the application does

- Looks up a Chess.com username using the public Chess.com Published Data API.
- Retrieves recent games from the latest available monthly archives.
- Displays a small performance overview for the games loaded.
- Lets the user select a game and replay it move by move on an interactive chessboard.
- Uses `chess.js` to parse PGN and generate FEN positions for replay.
- Sends the selected game's move record to the configured OpenAI model to generate coaching notes.
- Keeps the OpenAI API key on the server rather than exposing it in browser code.

## Architecture

The application uses a single Node.js and Express service.

1. The browser sends a Chess.com username or game-analysis request to the Express server.
2. The server retrieves public game data from the Chess.com Published Data API.
3. The server parses the PGN and replays the moves with `chess.js`, producing move information and FEN snapshots.
4. For coaching feedback, the server sends a compact representation of the selected game's moves to the OpenAI API.
5. The server returns the game data and generated coaching notes to the browser for display.

The application is deployed on Render.

- **Live application:** https://ai-coach-for-assignment.onrender.com
- **Source repository:** https://github.com/Rishi-2108/AI-Coach-For-Assignment

## Main design decisions and trade-offs

- **Public game data:** The application uses Chess.com's published-data API and does not request a user's Chess.com password or private account access.
- **Server-side AI integration:** The OpenAI API key is kept in the server environment. This avoids exposing the secret in client-side JavaScript.
- **Single-service architecture:** Express handles the API integration and application routes in one service. This keeps the project straightforward to run and deploy for a small take-home assignment.
- **Move replay:** PGN is parsed with `chess.js`; FEN snapshots let the browser display the board at each selected move.
- **LLM coaching rather than engine analysis:** The language model provides accessible explanations from the recorded move sequence. This avoids presenting unverified engine scores as facts, but it also means the feedback is not a substitute for chess-engine evaluation.
- **Lightweight interface:** A custom board renderer keeps the interface implementation small, but has less functionality and validation than a mature chessboard component.

## Limitations

- The application does not currently run Stockfish or another chess engine.
- It does not calculate centipawn loss, best moves, engine accuracy, or verified blunders.
- AI-generated coaching comments can be incomplete or mistaken and should be treated as learning suggestions, not authoritative analysis.
- The performance overview is based only on the small sample of recent games retrieved by the application; it is not a long-term performance assessment.
- The board replay currently assumes a standard starting position.
- The current version does not include a comprehensive automated test suite, persistent player history, or advanced rate limiting and caching.

## Possible future improvements

1. Integrate Stockfish and compare positions before and after moves before making engine-based claims.
2. Add automated tests for API routes, PGN parsing, move navigation, and error handling.
3. Add rate limiting, caching, and clearer handling of upstream API failures.
4. Support custom starting positions and additional PGN edge cases.
5. Save game history and provide progress trends and personalized study plans.

## AI assistance

AI assistance was used during development for planning, understanding API integrations, implementation support, debugging, and documentation. The developer should be prepared to explain the code, review the implementation, and discuss the decisions and limitations described here. Any AI-generated code or explanations should be checked against the actual implementation before submission.

## Running the project

See [README.md](README.md) for requirements, environment variables, and local setup instructions. Do not commit a real `.env` file or API credentials.
