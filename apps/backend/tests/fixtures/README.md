# Recorded fixtures

Recorded on 2026-12-15 from live public endpoints. They contain no API keys. Every value is public on-chain or market data.

| Folder | Source | Notes |
|---|---|---|
| `coingecko/` | `api.geckoterminal.com/api/v2/networks/solana/...` | GeckoTerminal is the engine behind CoinGecko's Onchain DEX API and returns the same JSON:API shapes. These were recorded without a CoinGecko key, so CoinGecko itself still needs a live run with a key (`pnpm test:live`). |
| `jupiter/` | `api.jup.ag/swap/v2/order` and `/execute`, keyless | `order-taker-*` used a freshly generated, unfunded wallet. **`order-taker-synthetic-buildable.json` is synthetic**: it is derived from the live response, and its `transaction` is a placeholder rather than a real transaction. |
| `rpc/` | `api.mainnet-beta.solana.com` (the Helius RPC uses the same JSON-RPC API) | `tx.json` is a real version-1 transaction, an arbitrage swap through the Orca SOL/USDC pool. |
