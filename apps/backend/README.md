# DepthGuard backend

Fastify + TypeScript API for Solana liquidity analytics, execution-risk scoring, and quoting with Jupiter Swap API V2. Users authorize every swap in their own wallet (Phantom). The backend never signs a transaction and never starts one on its own.

## Setup

```bash
pnpm install
cp .env.example .env    # add COINGECKO_API_KEY; HELIUS_RPC_URL recommended
pnpm dev                # tsx watch, http://localhost:4000
pnpm build && pnpm start
pnpm test               # unit + fixture integration tests (no network)
pnpm test:live          # real APIs; CoinGecko part needs COINGECKO_API_KEY
pnpm typecheck
```

Node ≥ 20. The backend runs on its own and has no runtime dependency on other workspace packages.

## What needs which credential

| Integration | Without credentials | With credentials |
|---|---|---|
| CoinGecko Onchain | Market, pool, analytics endpoints return `503 COINGECKO_NOT_CONFIGURED`. Risk analysis returns `Indeterminate`. | Full functionality |
| Jupiter Swap API V2 | Works at 0.5 req/s | Higher limits with `JUPITER_API_KEY` |
| Solana RPC | Public mainnet RPC (rate limited) | `HELIUS_RPC_URL` |

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Integration status; live RPC health check |
| GET | `/api/markets/solana?page=` | Top Solana pools with normalized market data |
| GET | `/api/markets/token/:mint?page=` | Token view: reference price, observed liquidity, concentration, excluded pools |
| GET | `/api/pools/token/:mint?page=&sort=` | Normalized pools for a token |
| GET | `/api/pools/:address` | Pool detail |
| GET | `/api/analytics/:mint?timeframe=&aggregate=&window=` | Volatility (with rolling series), reference price, concentration, recent trades |
| POST | `/api/risk/analyze` | Risk score for a proposed swap `{inputMint, outputMint, amount, slippageBps?}` |
| POST | `/api/trade/quote` | Jupiter quote only (nothing to sign) |
| POST | `/api/trade/order` | Quote plus unsigned transaction for `taker` |
| POST | `/api/trade/execute` | Relay a transaction the user has signed `{signedTransaction, requestId}` |
| POST | `/api/trade/receipt` | On-chain verification `{signature, owner, inputMint, outputMint, requestId?, quotedOutAmount?, minOutAmount?}` |

Rules that apply to every endpoint:
- `amount` is always an integer string in base units.
- Every response carries an `x-request-id` header.
- Errors have the shape `{error: {code, message, details?, requestId}}`.

### Trade flow

1. `POST /api/trade/quote` (optional, for display).
2. `POST /api/trade/order` returns `order.transaction` (base64, unsigned), `requestId` and `lastValidBlockHeight`.
3. The frontend asks Phantom to sign `order.transaction`.
4. `POST /api/trade/execute` relays the signed transaction to Jupiter. Each `requestId` can be submitted **once**; a repeat gets `409`. If the outcome is ambiguous (timeout or 5xx), resubmission stays blocked until a receipt has been checked.
5. `POST /api/trade/receipt` checks the result on-chain. The status is `success` only when all of these hold:
   - the transaction is confirmed or finalized, with no error;
   - the owner signed it;
   - the owner's output-token balance increased.

   It reports `below_minimum` when the output falls short of the quoted minimum. A returned signature alone never counts as success.

`/execute` is the one route not in the original spec. It exists so the Jupiter key stays server-side and duplicate submissions can be blocked.

## Architecture

```
routes/ → controllers/ (Zod request parsing) → services/ → algorithms/ (pure, tested)
                                                  ↘ clients (HTTP, Zod-validated responses)
```

- `services/coingecko`: client (JSON:API schemas), mapper (to internal types, with missing-field flags), service (TTL cache).
- `services/jupiter`: `GET /swap/v2/order`, `POST /swap/v2/execute`.
- `services/solana`: JSON-RPC client (reads only), balances (with owner, mint and program checks), transactions and balance deltas.
- `services/market`: pool eligibility, reference price, market views.
- `services/risk`: assembles the four risk components for a swap.
- `services/execution`: order tracking with duplicate-submit protection, and receipts.
- `utils/http-client.ts`: timeouts; bounded retries with backoff (honouring `Retry-After` on 429) for **safe reads only**; Zod validation of every upstream response. API keys travel in headers or in the RPC URL, and the logger and error output strip query strings.

### Caching

The in-memory TTL cache records `fetchedAt`: 30s for pools, 60s for OHLCV, 15s for trades. Concurrent misses share one request. Quotes, orders and signed transactions are never cached.

### Rate limits

120 req/min per IP by default. 20/min for risk, analytics, quote, order and receipt; 10/min for execute.

## Data rules

### Pool eligibility

Configured in `src/config/constants.ts`. A pool is excluded, with the reason reported, when:
- its liquidity is missing or below $10k;
- it had fewer than 10 swaps in 24h (CoinGecko gives no per-pool update time, so recent activity is the freshness signal);
- its reported liquidity is more than 50× its 24h volume.

That last rule comes from live data: spoofed pools report $1–6B of "liquidity" on about $1M of volume. CoinGecko's default token-pool ranking (liquidity and volume) returned 19 such pools and 1 real one for USDC. Pool discovery therefore ranks by **24h volume**. That surfaces wash-traded pools with almost no liquidity instead, and the minimum-liquidity rule removes those.

### Reference price

1. Keep only eligible pools that contain the mint.
2. Take the unweighted median price.
3. Drop pools more than 2% from the median.
4. Take the liquidity-weighted mean of the rest.

With fewer than 2 pools left, the result is `insufficient_data`; no price is produced. The median is unweighted so that one pool with inflated liquidity can't define "normal".

## Algorithms

| Module | Definition |
|---|---|
| `volatility.ts` | Log returns rₜ = ln(Pₜ/Pₜ₋₁), rejecting missing, zero or invalid prices without bridging across them. Sample σ uses n−1. Windows are configurable, plus a rolling series. Annualization is applied only with stated periods/year. |
| `liquidity-pressure.ts` | LP = notional / observed liquidity: ratio, %, interpretation, confidence (by pool count), timestamp. This measures size against depth; it is **not** price impact. |
| `pool-concentration.ts` | shareᵢ = Lᵢ/ΣL and HHI = Σshare², deduplicated by address. |
| `price-deviation.ts` | D = \|P_quote − P_ref\| / P_ref × 100, with both prices and the signed value. |
| `price-impact.ts` | Keeps three quantities separate: Jupiter's route-estimated impact, quote-to-reference deviation, and realized deviation (from the receipt). Nothing is inferred from TVL. |
| `risk-normalization.ts` | Linear map from a configurable `{low, high}` band to 0–100. |
| `risk-engine.ts` | R = 0.30L + 0.25V + 0.20C + 0.25D. |

### Risk engine and missing data

The risk-engine rules for missing inputs:
- Missing components are reported as `null` with a reason, never as 0.
- `score` uses the available weights, and `scoreRange` shows the minimum and maximum the missing inputs could produce.
- `classification` is definitive only when the whole range falls in one class; otherwise it is `Indeterminate`, plus `atLeast`.
- If liquidity pressure or quote deviation is missing, `dataQuality` is `insufficient`.

Classes: Low 0–24, Moderate 25–49, High 50–74, Critical 75–100. Weights, bands and thresholds are **configurable heuristics**. They are not validated probabilities of loss.

Default normalization bands:

| Component | Raw metric | 0 at | 100 at |
|---|---|---|---|
| Liquidity pressure | notional / liquidity | 0.1% | 5% |
| Volatility | hourly log-return σ (24 returns) | 0.2% | 3% |
| Concentration | HHI of pair pools | 0.15 | 1.0 |
| Quote deviation | % | 0.1% | 3% |

## Tests

- `tests/algorithms`: unit tests with hand-computed expectations, covering missing data and outliers.
- `tests/services`: CoinGecko, Jupiter, RPC and receipt clients against **recorded, sanitized live responses**; `tests/fixtures/README.md` says where each one came from.
- `tests/routes`: the full HTTP stack through `app.inject` with mocked upstreams.
- `tests/live`: real APIs (`pnpm test:live`).

## Verification status (2026-12-15)

| Integration | Status |
|---|---|
| Jupiter Swap API V2 `/order` (quote) | ✅ Tested live; schema verified against the Metis and JupiterZ routers |
| Jupiter `/order` with taker | ⚠️ Live error path tested (unfunded wallet → `Insufficient funds`). The buildable path is tested only against a **synthetic** fixture, because a live run needs a funded wallet. |
| Jupiter `/execute` | ⚠️ Live error response recorded (decode failure). Not yet tested with a real signed transaction. |
| Solana RPC (health, balances, statuses, v1 `getTransaction`, receipt) | ✅ Tested live on public mainnet RPC. Helius uses the same JSON-RPC methods but was not tested here with a Helius key. |
| CoinGecko Onchain API | ⚠️ **Not yet tested with a CoinGecko key.** Paths, auth and parameters follow the current docs. Response handling is tested against GeckoTerminal responses (same JSON:API schema). Run `pnpm test:live` with `COINGECKO_API_KEY` set to confirm. |
