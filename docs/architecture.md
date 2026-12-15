# DepthGuard Architecture

DepthGuard is organized as a `pnpm` monorepo with three core runtime layers:

1. **Frontend (`apps/frontend`)**: Next.js App Router application providing market depth overviews, risk simulation, guarded trade execution, analytics, and execution history.
2. **Backend (`apps/backend`)**: Express + TypeScript API aggregating market/pool data (CoinGecko, Jupiter, Solana RPC), running deterministic risk/liquidity algorithms, and managing guarded trade orchestration.
3. **On-Chain Program (`programs/depthguard`)**: Anchor Solana program enforcing pre-trade commitments (`begin_trade`), minimum output settlement (`finalize_trade`), and cancellation (`cancel_trade`).

Shared domain types, Zod validation schemas, and constants live in `packages/shared-types`, `packages/validation`, and `packages/config`.
