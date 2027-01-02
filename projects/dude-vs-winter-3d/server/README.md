# Winter Survival 3D — Frostwilds · Local server & shared leaderboard

Zero-dependency Node.js server (no `npm install` needed). It does two things:

1. Serves the game (same static files as GitHub Pages).
2. Adds an online leaderboard API and injects `<meta name="dvw-leaderboard" content="/api/leaderboard">` into `index.html`, so the in-game **Records & Bestiary → Leaderboard** panel switches from local bests to the shared top 10 automatically.

## Run

```bash
node server/server.js          # http://127.0.0.1:8780/
node server/server.js 9000     # custom port
```

Open `http://127.0.0.1:8780/` in a browser and play. When you win, your run is posted as `{ name, day, clock, difficulty, mode, date }` and shown in the album leaderboard.

## API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/leaderboard?mode=&date=&limit=` | Top scores (default top 10). `mode` = `full` / `expedition` / `daily`; `date` (`YYYY-MM-DD`) filters `daily` runs. |
| `POST` | `/api/leaderboard` | Body: `{ name, day, clock, difficulty, mode, date }`. Returns `{ ok, rank, total, top }`. Validated, sanitised, de-duplicated (same name + day + ~45 s clock is replaced). |

Scores persist in `server/leaderboard.json` (created on first win; not required in git). Validation: `day` 1–9999, `clock` 0–1e8, difficulty in `cozy|standard|frostbound`, mode in `full|expedition|daily`, name ≤ 16 chars (control chars & `<>` stripped).

## Deploying the leaderboard publicly

The game only needs `window.DVW_LEADERBOARD_URL` (or the `<meta name="dvw-leaderboard">` tag) pointing at any HTTPS endpoint that implements the same two routes. Put the server behind a reverse proxy / small VPS or port it to a serverless function (the `.json` file can be swapped for KV/DB).

On plain GitHub Pages (no API), the game stays fully playable: the leaderboard panel shows your local top runs from `profile.records.runsLog` and no network request is made.
