export const DEPTHGUARD_CONSTANTS = {
  DEFAULT_SLIPPAGE_BPS: 50,
  MAX_SLIPPAGE_BPS: 500,
  DEFAULT_RISK_THRESHOLD: 70,
  DEFAULT_REQUEST_TIMEOUT_MS: 8000,
  QUOTE_MAX_AGE_MS: 30_000,
  SOLANA_CLUSTERS: ['mainnet-beta', 'devnet', 'testnet', 'localnet'] as const,
} as const;

export type SolanaCluster = (typeof DEPTHGUARD_CONSTANTS.SOLANA_CLUSTERS)[number];

export interface SupportedTokenConfig {
  symbol: string;
  name: string;
  mint: string;
  decimals: number;
}

/**
 * Canonical Solana mainnet-beta token mints and exact decimal precision.
 */
export const SUPPORTED_SOLANA_TOKENS: readonly SupportedTokenConfig[] = [
  {
    symbol: 'SOL',
    name: 'Wrapped SOL',
    mint: 'So11111111111111111111111111111111111111112',
    decimals: 9,
  },
  {
    symbol: 'USDC',
    name: 'USD Coin',
    mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    decimals: 6,
  },
  {
    symbol: 'USDT',
    name: 'Tether USD',
    mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
    decimals: 6,
  },
  {
    symbol: 'JUP',
    name: 'Jupiter',
    mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
    decimals: 6,
  },
  {
    symbol: 'BONK',
    name: 'Bonk',
    mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    decimals: 5,
  },
] as const;
