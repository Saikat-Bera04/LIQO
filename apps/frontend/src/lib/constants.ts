import { SUPPORTED_SOLANA_TOKENS } from '@depthguard/config';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export const SOLANA_RPC_URL =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? 'https://api.mainnet-beta.solana.com';

export const SOLANA_EXPLORER_URL =
  process.env.NEXT_PUBLIC_SOLANA_EXPLORER_URL ?? 'https://solscan.io';

export const DEPTHGUARD_PROGRAM_ID =
  process.env.NEXT_PUBLIC_DEPTHGUARD_PROGRAM_ID ??
  'Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS';

export const DEFAULT_BASE_MINT =
  SUPPORTED_SOLANA_TOKENS[0]?.mint ?? 'So11111111111111111111111111111111111111112';

export const DEFAULT_QUOTE_MINT =
  SUPPORTED_SOLANA_TOKENS[1]?.mint ?? 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

export const REQUEST_TIMEOUT_MS = 10_000;
