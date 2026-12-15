# DepthGuard

Solana liquidity depth analysis, execution risk scoring, and guarded trade execution monorepo.

## Structure

- `apps/frontend` — Next.js App Router dashboard, market depth explorer, risk analytics, and guarded trade execution UI
- `apps/backend` — Fastify + TypeScript API for market/pool aggregation, risk algorithms, quoting, and trade orchestration (see `apps/backend/README.md`)
- `programs/depthguard` — Anchor Solana program implementing `begin_trade`, `finalize_trade`, and `cancel_trade`
- `packages/shared-types` — Shared TypeScript domain models and API contracts
- `packages/validation` — Shared Zod schemas for request/response validation
- `packages/config` — Shared TypeScript and environment configuration
- `docs/` — Architecture, API contracts, and risk/liquidity algorithm specifications

## Getting Started

```bash
pnpm install
cp .env.example .env
pnpm dev
```

## Scripts

- `pnpm dev` — Run frontend and backend in parallel
- `pnpm build` — Build all workspace packages and apps
- `pnpm typecheck` — Typecheck all packages and apps
- `pnpm test` — Run tests across the workspace
