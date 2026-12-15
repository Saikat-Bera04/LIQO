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
| DepthGuard program | Guarded endpoints return `503 GUARD_UNAVAILABLE` unless `DEPTHGUARD_PROGRAM_ID` is executable on the RPC's cluster | Nothing to configure beyond the RPC |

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
| POST | `/api/trade/quote` | Quote only (nothing to sign). `cluster: "devnet"` quotes Orca's devnet pool instead of Jupiter |
| POST | `/api/trade/order` | Quote plus unsigned transaction for `taker` |
| POST | `/api/trade/execute` | Relay a transaction the user has signed `{signedTransaction, requestId}` |
| POST | `/api/trade/guarded-order` | Route wrapped in DepthGuard `begin_trade`/`finalize_trade`, unsigned. Body as `/order` plus `cluster` (`mainnet` default, or `devnet`) |
| POST | `/api/trade/guarded-submit` | Send a signed guarded transaction `{signedTransaction, requestId}` |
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

### Guarded flow (DepthGuard)

Jupiter's `/execute` refuses transactions it did not build, so guarded swaps take a separate path:

1. `POST /api/trade/guarded-order`:
   - fetches `GET /swap/v2/build` with `maxBytes = 1232 − 220`, leaving room for the guard;
   - wraps the swap as: compute budget → setup → `begin_trade` → swap → `finalize_trade` → cleanup;
   - simulates the transaction and sets the compute-unit limit to 1.2× the units used;
   - returns it unsigned, along with `requestId` (`dg-<tradeId>`) and `guard` (`tradeId`, `session`, `minimumOutput`).

   The minimum is Jupiter's slippage-adjusted `otherAmountThreshold`, now enforced by the program on the wallet's own output account. A failing simulation returns `422 GUARD_SIMULATION_FAILED`.
2. The wallet signs it.
3. `POST /api/trade/guarded-submit` sends the transaction over RPC only if it still carries the issued order intact; otherwise it returns `400 TRANSACTION_MISMATCH` with the reason. Wallets edit transactions while signing (Phantom adds its own safety assertions and may set priority fees), so the check is not byte equality (`guard.verify.ts`):
   - same fee payer and blockhash, and no lookup tables the backend did not supply;
   - every issued instruction except compute-budget ones is present, unmodified and in order;
   - nothing is inserted between `begin_trade` and `finalize_trade`, and no DepthGuard instruction is added.

   Wallet-added instructions elsewhere are allowed and listed in `submission.walletAddedPrograms`. Each order can be sent once. A preflight rejection allows a retry; an ambiguous failure blocks resubmission until a receipt has been checked.
4. `POST /api/trade/receipt` with the `dg-` requestId also requires DepthGuard's on-chain `ExecutionReceipt` event for that trade id, read from the program's self-CPI. Without it the status is `failed`: "not a protected execution". `receipt.guard` carries the decoded event.

**Devnet.** Jupiter has no devnet routing. With `cluster: "devnet"`, quotes and guarded orders use Orca's Whirlpool program on its devnet SOL/devUSDC pool (`3KBZiL2g8C7tiJ32hTv5v3KM7aK9htpqTw4cTXz1HvPt`); devUSDC is Orca's test token. The transaction is sent and verified through `DEVNET_RPC_URL`, and the guard is identical. Devnet is guarded-only. `pnpm e2e:guard-devnet` makes two real guarded devnet swaps (SOL→devUSDC→SOL) with a local devnet keypair.

`GET /api/health` reports `integrations.depthguard.{mainnet,devnet}.deployed`, and the frontend offers guarded mode only when it is `true`. Jupiter routes exist only on mainnet, so guarded swaps need the program deployed on mainnet. Today it is deployed only on devnet.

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
- `scripts/guard-fork-e2e.ts` (`pnpm e2e:guard-fork`): runs the guarded flow end-to-end through the HTTP API on a local mainnet fork, with the real program, a real Jupiter route and a test wallet. It needs `solana-test-validator` and the built program.

## Verification status (2026-12-15)

| Integration | Status |
|---|---|
| Jupiter Swap API V2 `/order` (quote) | ✅ Tested live; schema verified against the Metis and JupiterZ routers |
| Jupiter `/order` with taker | ⚠️ Live error path tested (unfunded wallet → `Insufficient funds`). The buildable path is tested only against a **synthetic** fixture, because a live run needs a funded wallet. |
| Jupiter `/execute` | ⚠️ Live error response recorded (decode failure). Not yet tested with a real signed transaction. |
| Solana RPC (health, balances, statuses, v1 `getTransaction`, receipt) | ✅ Tested live on public mainnet RPC and on Helius. |
| Orca devnet + DepthGuard (guarded flow, devnet) | ✅ Real devnet transactions, 2026-12-15. Through the API: SOL→devUSDC (received 223854 ≥ 221615) and devUSDC→SOL (4980025 ≥ 4930224). Through the browser UI with a Wallet Standard test wallet: `4ajuEszYS1QwCRYK7Ws8xFnFfYQjT3foPrGjVB8p49d9AGdjDtJhQnCUoWrRZq5Yvi2LBdMPnS1fLv2eY1RqXBwq` (BeginTrade → Orca SwapV2 → FinalizeTrade). |
| Jupiter `/build` + DepthGuard (guarded flow) | ✅ End-to-end on a mainnet fork (`pnpm e2e:guard-fork`): a 4-hop Whirlpool route, 1159-byte transaction, received 562879 ≥ minimum 557251 per the on-chain receipt; a modified transaction and a resubmission were both refused. ❌ Not run on mainnet: the program is not deployed there. |
| CoinGecko Onchain API | ✅ Tested live with a demo key (`pnpm test:live`). |
