# DepthGuard Frontend

Institutional-grade Solana execution intelligence and guarded swap terminal built with Next.js App Router, TypeScript, Tailwind CSS, Zustand, Recharts, and Phantom wallet integration.

## Setup

```bash
cp .env.example .env.local
pnpm --filter @depthguard/frontend dev
```

## Environment Variables

- `NEXT_PUBLIC_API_URL` — Base URL of the Fastify backend (default `http://localhost:4000/api`)
- `NEXT_PUBLIC_SOLANA_RPC_URL` — Public Solana RPC URL for client-side balance reads
- `NEXT_PUBLIC_SOLANA_EXPLORER_URL` — Block explorer base URL (default `https://solscan.io`)
- `NEXT_PUBLIC_DEPTHGUARD_PROGRAM_ID` — DepthGuard Anchor program ID
