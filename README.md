# DepthGuard

Solana liquidity depth analysis, execution risk scoring, and guarded trade execution monorepo.

## Structure

- `apps/frontend` — Next.js App Router dashboard, market depth explorer, risk analytics, and guarded trade execution UI
- `apps/backend` — Fastify + TypeScript API for market/pool aggregation, risk algorithms, quoting, and trade orchestration (see `apps/backend/README.md`)
- `programs/depthguard` — Anchor program: `begin_trade` / `finalize_trade` minimum-output guard (see `programs/depthguard/README.md`)
- `packages/shared-types` — Shared TypeScript domain models and API contracts
- `packages/config` — Shared TypeScript and environment configuration

## Getting Started

```bash
pnpm install
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env.local
pnpm dev
```

## Scripts

- `pnpm dev` — Run frontend and backend in parallel
- `pnpm build` — Build all workspace packages and apps
- `pnpm typecheck` — Typecheck all packages and apps
- `pnpm test` — Run tests across the workspace
