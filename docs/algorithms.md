# DepthGuard Risk & Liquidity Algorithms

All scoring algorithms live in `apps/backend/src/algorithms/` and normalize sub-scores onto a `0..100` scale (higher = greater execution risk):

- **Volatility (`volatility.ts`)**: Realized log-return standard deviation over recent spot prices, normalized against a 5% period benchmark.
- **Liquidity (`liquidity.ts`)**: Ratio of `tradeSizeUsd` to effective ±2% orderbook/AMM depth (`min(bidDepth2PctUsd, askDepth2PctUsd)`).
- **Concentration (`concentration.ts`)**: Top LP share percentage (`0..100`).
- **Price Impact (`price-impact.ts`)**: Constant-product impact estimate in basis points: `tradeSizeUsd / (poolReserveUsd + tradeSizeUsd) * 10_000`.
- **Price Deviation (`price-deviation.ts`)**: Absolute divergence in basis points between pool spot price and reference price.
- **Composite Engine (`risk-engine.ts`)**: Weighted sum:
  - Liquidity: 35%
  - Price Impact: 25%
  - Volatility: 15%
  - Concentration: 15%
  - Price Deviation: 10%
