/**
 * Response contracts of the DepthGuard backend (apps/backend), mirrored from
 * its types. Decimal values arrive as strings to preserve precision; `null`
 * means unavailable, never zero.
 */

// ---------------------------------------------------------------------------
// Frontend view helpers

export type DataStatus = 'live' | 'cached' | 'unavailable';

export interface DataProvenance {
  status: DataStatus;
  source: string;
  fetchedAt: string | null;
  stale: boolean;
  note?: string;
}

export interface TokenInfo {
  mint: string;
  symbol: string;
  name: string;
  decimals: number;
}

// ---------------------------------------------------------------------------
// GET /api/health

export interface HealthResponse {
  status: 'ok' | 'degraded';
  service: string;
  timestamp: string;
  integrations: {
    coingecko: { configured: boolean; plan: string };
    jupiter: { apiKeyConfigured: boolean };
    rpc: { ok: boolean; provider: string; health?: string; slot?: number; latencyMs?: number; error?: string };
    depthguard: { mainnet: GuardStatus; devnet: GuardStatus };
  };
}

export interface GuardStatus {
  programId: string;
  /** Executable on the cluster behind the backend's RPC. Guarded swaps require it. */
  deployed: boolean;
  checkedAt: string;
  error?: string;
}

// ---------------------------------------------------------------------------
// Pools and markets

export interface TokenRef {
  mint: string;
  symbol: string | null;
  name: string | null;
  decimals: number | null;
}

export interface NormalizedPool {
  source: 'coingecko-onchain';
  network: string;
  address: string;
  name: string | null;
  dex: string | null;
  baseToken: TokenRef;
  quoteToken: TokenRef;
  baseTokenPriceUsd: string | null;
  quoteTokenPriceUsd: string | null;
  liquidityUsd: string | null;
  volume24hUsd: string | null;
  priceChange24hPct: string | null;
  transactions24h: number | null;
  transactions1h: number | null;
  poolCreatedAt: string | null;
  fetchedAt: string;
  missingFields: string[];
}

export interface ExcludedPool {
  address: string;
  reason: string;
}

export interface ReferencePriceOk {
  status: 'ok';
  mint: string;
  priceUsd: string;
  method: string;
  poolsUsed: { address: string; priceUsd: string; liquidityUsd: string; weight: number }[];
  excluded: ExcludedPool[];
  medianPriceUsd: string;
  dispersionPct: number;
  fetchedAt: string;
  decimals: number | null;
  symbol: string | null;
}

export interface ReferencePriceInsufficient {
  status: 'insufficient_data';
  mint: string;
  reason: string;
  excluded: ExcludedPool[];
  fetchedAt: string;
  decimals: number | null;
  symbol: string | null;
}

export type ReferencePrice = ReferencePriceOk | ReferencePriceInsufficient;

export interface PoolConcentration {
  shares: { address: string; liquidityUsd: string; share: number }[];
  /** Herfindahl–Hirschman index over pool liquidity shares, 0..1. */
  hhi: number | null;
  poolsUsed: number;
  totalLiquidityUsd: string;
  duplicatesRemoved: number;
  invalidExcluded: number;
}

/** GET /api/markets/token/:mint */
export interface TokenMarketResponse {
  network: string;
  mint: string;
  fetchedAt: string;
  cached: boolean;
  referencePrice: ReferencePrice;
  summary: {
    poolsReturned: number;
    eligiblePools: number;
    observedLiquidityUsd: string;
    volume24hUsd: string;
    concentration: PoolConcentration;
    excludedPools: ExcludedPool[];
    coverageNote: string;
  };
}

/** GET /api/pools/token/:mint */
export interface TokenPoolsResponse {
  mint: string;
  page: number;
  sort: string;
  fetchedAt: string;
  cached: boolean;
  pools: NormalizedPool[];
}

// ---------------------------------------------------------------------------
// GET /api/analytics/:mint

export interface OhlcvCandle {
  /** Unix seconds. */
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface VolatilityAnalytics {
  sigma?: number | null;
  returnsUsed?: number;
  window?: number;
  poolAddress?: string;
  frequency?: string;
  annualized?: number | null;
  annualizationAssumption?: string;
  candles?: OhlcvCandle[];
  fetchedAt?: string;
  missingReason?: string;
}

export interface TokenAnalyticsResponse {
  mint: string;
  network: string;
  fetchedAt: string;
  referencePrice: ReferencePrice;
  concentration: PoolConcentration;
  primaryPool: NormalizedPool | null;
  eligiblePools: number;
  excludedPools: ExcludedPool[];
  volatility: VolatilityAnalytics;
  trades: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// POST /api/risk/analyze

export type RiskClass = 'Low' | 'Moderate' | 'High' | 'Critical';
export type RiskComponent = 'liquidityPressure' | 'volatility' | 'concentration' | 'quoteDeviation';

export interface ComponentScore {
  component: RiskComponent;
  weight: number;
  rawValue: number | null;
  /** 0–100; null = unavailable, never silently zero. */
  score: number | null;
  explanation: string;
  missingReason?: string;
}

export interface RiskResult {
  score: number | null;
  scoreRange: { min: number; max: number } | null;
  classification: RiskClass | 'Indeterminate';
  atLeast: RiskClass | null;
  dataQuality: 'complete' | 'partial' | 'insufficient';
  components: ComponentScore[];
  missing: string[];
  warnings: string[];
  disclaimer: string;
}

export interface TradeRequest {
  inputMint: string;
  outputMint: string;
  /** Integer base units. */
  amount: string;
  slippageBps: number;
}

export interface RiskAnalysisResponse {
  request: TradeRequest;
  risk: RiskResult;
  metrics: {
    tradeNotionalUsd: string | null;
    liquidityPressure: { ratio: number; percentage: number; interpretation: string; poolsObserved: number } | null;
    concentration: PoolConcentration | null;
    volatility: { sigma: number | null; frequency?: string; returnsUsed?: number } | null;
    quoteDeviation: { deviationPct: number; signedDeviationPct: number; quotePrice: string; referencePrice: string } | null;
    priceImpact: { estimatedImpactPct: number | null; quoteToReferenceDeviationPct: number | null } | null;
  };
  referencePrices: { input: ReferencePrice | null; output: ReferencePrice | null };
  quote: QuoteSummary | null;
  sourceTimestamps: Record<string, string | null>;
}

// ---------------------------------------------------------------------------
// Trade: POST /api/trade/quote | order | execute | receipt

export interface RouteHop {
  ammKey: string;
  label: string;
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  percent: number | null;
}

export interface QuoteSummary {
  /** Jupiter on mainnet; Orca's devnet pool on devnet. */
  source: 'jupiter-swap-v2' | 'orca-whirlpool-devnet';
  requestId: string;
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  /** Minimum output after slippage (base units). */
  minOutAmount: string;
  slippageBps: number | null;
  /** Percent. */
  priceImpactPct: number | null;
  inUsdValue: number | null;
  outUsdValue: number | null;
  router: string | null;
  route: RouteHop[];
  fetchedAt: string;
  expiresAt: string;
}

export interface OrderSummary extends QuoteSummary {
  taker: string;
  /** Unsigned base64 transaction for the wallet to sign. */
  transaction: string;
  lastValidBlockHeight: string | null;
}

export interface ExecuteResult {
  requestId: string;
  status: 'Success' | 'Failed';
  signature: string | null;
  code: number | null;
  error: string | null;
  slot: string | null;
  note: string;
}

export interface TokenDelta {
  mint: string;
  delta: string;
  method: string;
}

export interface Receipt {
  signature: string;
  owner: string;
  status: 'success' | 'failed' | 'pending' | 'not_found' | 'below_minimum';
  confirmationStatus: 'processed' | 'confirmed' | 'finalized' | null;
  slot: number | null;
  blockTime: string | null;
  ownerSigned: boolean | null;
  onChainError: unknown;
  feeLamports: number | null;
  inputDelta: TokenDelta | null;
  outputDelta: TokenDelta | null;
  realizedExecutionDeviationPct: number | null;
  /** DepthGuard's on-chain ExecutionReceipt, when the transaction carried the guard. */
  guard: GuardReceipt | null;
  checks: string[];
}

/** Decoded ExecutionReceipt event (base units of the output mint). */
export interface GuardReceipt {
  programId: string;
  user: string;
  tradeId: string;
  outputMint: string;
  outputTokenAccount: string;
  initialBalance: string;
  finalBalance: string;
  receivedAmount: string;
  minimumOutput: string;
  slot: string;
}

/** Jupiter /build route wrapped in DepthGuard begin_trade / finalize_trade, unsigned. */
export interface GuardedOrderSummary extends Omit<QuoteSummary, 'requestId'> {
  cluster: 'mainnet' | 'devnet';
  requestId: string;
  taker: string;
  transaction: string;
  lastValidBlockHeight: string;
  guard: {
    programId: string;
    tradeId: string;
    session: string;
    outputTokenAccount: string;
    minimumOutput: string;
    computeUnitLimit: number;
  };
}

export interface GuardedSubmitResult {
  requestId: string;
  signature: string;
  walletAddedPrograms: string[];
  note: string;
}

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown; requestId?: string };
}
