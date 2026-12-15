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
  source: 'jupiter-swap-v2' | 'orca-whirlpool-devnet';
  requestId: string;
  inputMint: string;
  outputMint: string;
  inAmount: string;
  /** Expected output (base units). */
  outAmount: string;
  /** Minimum output after slippage (base units). */
  minOutAmount: string;
  slippageBps: number | null;
  /** Jupiter-supplied price impact in percent, when present. */
  priceImpactPct: number | null;
  inUsdValue: number | null;
  outUsdValue: number | null;
  router: string | null;
  route: RouteHop[];
  fetchedAt: string;
  /** Our freshness limit for presenting this quote to the user. */
  expiresAt: string;
}

export interface OrderSummary extends QuoteSummary {
  taker: string;
  /** Unsigned base64 transaction for the user to sign in Phantom. */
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
  /** Jupiter's report only — confirm independently with POST /api/trade/receipt. */
  note: string;
}

export interface TokenDelta {
  mint: string;
  /** Signed change in base units for the owner. */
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
  /** (actual - quoted) / quoted × 100, when a quoted output was supplied. */
  realizedExecutionDeviationPct: number | null;
  /** DepthGuard's on-chain ExecutionReceipt, when the transaction carried the guard. */
  guard: GuardReceipt | null;
  checks: string[];
}

/** Decoded ExecutionReceipt event. Amounts are base units of the output mint. */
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

export interface GuardStatus {
  programId: string;
  /** Executable on the cluster behind the backend's RPC. Guarded orders require it. */
  deployed: boolean;
  checkedAt: string;
  error?: string;
}

/** Jupiter /build route wrapped in begin_trade / finalize_trade, unsigned. */
export interface GuardedOrderSummary extends Omit<QuoteSummary, 'requestId'> {
  cluster: 'mainnet' | 'devnet';
  /** `dg-<tradeId>` (mainnet) or `dg-dev-<tradeId>`: pass to /api/trade/guarded-submit and /api/trade/receipt. */
  requestId: string;
  taker: string;
  transaction: string;
  lastValidBlockHeight: string;
  guard: {
    programId: string;
    tradeId: string;
    session: string;
    outputTokenAccount: string;
    /** Enforced on-chain by finalize_trade against the output account's balance change. */
    minimumOutput: string;
    computeUnitLimit: number;
  };
}

export interface GuardedSubmitResult {
  requestId: string;
  signature: string;
  /** Programs of instructions the wallet added while signing (outside the guarded swap). */
  walletAddedPrograms: string[];
  /** Sent, not settled: confirm with POST /api/trade/receipt. */
  note: string;
}
