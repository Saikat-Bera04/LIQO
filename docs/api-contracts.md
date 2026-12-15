# DepthGuard API Contracts

Base URL: `http://localhost:4000/api`

- `GET /health` — Service health and configured program ID
- `GET /markets` — List tracked Solana markets with summary risk scores
- `GET /markets/:pair` — Fetch a single market by pair (e.g. `SOL-USDC`)
- `GET /pools?pair=SOL/USDC` — Pool-level TVL and ±2% depth metrics
- `GET /analytics/overview` — Aggregated TVL, 24h volume, and average risk score
- `POST /risk/evaluate` — Evaluate execution risk (`{ pair, tradeSizeUsd, slippageBps }`)
- `POST /quotes` — Create a guarded quote (`{ inputMint, outputMint, amount, slippageBps }`)
- `GET /trades` — List tracked trades
- `POST /trades/begin` — Record a pending guarded trade
- `POST /trades/finalize` — Finalize a pending trade with `actualOutAmount`
- `POST /trades/cancel` — Cancel a pending trade
