export const DEPTHGUARD_CONSTANTS = {
  DEFAULT_SLIPPAGE_BPS: 50,
  MAX_SLIPPAGE_BPS: 500,
  DEFAULT_RISK_THRESHOLD: 70,
  SOLANA_CLUSTERS: ['mainnet-beta', 'devnet', 'testnet', 'localnet'] as const,
} as const;

export type SolanaCluster = (typeof DEPTHGUARD_CONSTANTS.SOLANA_CLUSTERS)[number];
