import { SUPPORTED_SOLANA_TOKENS } from '@depthguard/config';
import type { TokenInfo } from '@/types/market';
import { SOLANA_RPC_URL } from './constants';

export type Cluster = 'mainnet' | 'devnet';

export interface NetworkConfig {
  label: string;
  rpcUrl: string;
  tokens: TokenInfo[];
  /** Explorer query suffix for transaction links. */
  explorerSuffix: string;
  /** Jupiter routes exist only on mainnet; devnet swaps use Orca's devnet pool, guarded only. */
  standardSwapAvailable: boolean;
}

const WSOL = 'So11111111111111111111111111111111111111112';

export const NETWORKS: Record<Cluster, NetworkConfig> = {
  mainnet: {
    label: 'Mainnet',
    rpcUrl: SOLANA_RPC_URL,
    tokens: SUPPORTED_SOLANA_TOKENS.map((t) => ({ ...t })),
    explorerSuffix: '',
    standardSwapAvailable: true,
  },
  devnet: {
    label: 'Devnet',
    rpcUrl: process.env.NEXT_PUBLIC_SOLANA_DEVNET_RPC_URL ?? 'https://api.devnet.solana.com',
    tokens: [
      { mint: WSOL, symbol: 'SOL', name: 'Devnet SOL', decimals: 9 },
      // Orca's devnet test USDC (no real value); the only pair with a devnet pool here.
      { mint: 'BRjpCHtyQLNCo8gqRUr8jtdAj5AjPYQaoqbvcZiHok1k', symbol: 'devUSDC', name: 'Orca devnet USDC', decimals: 6 },
    ],
    explorerSuffix: '?cluster=devnet',
    standardSwapAvailable: false,
  },
};
