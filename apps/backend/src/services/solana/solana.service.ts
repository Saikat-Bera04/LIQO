import { env } from '../../config/env.js';

export class SolanaService {
  getRpcUrl(): string {
    return env.SOLANA_RPC_URL;
  }

  getProgramId(): string {
    return env.DEPTHGUARD_PROGRAM_ID;
  }

  async getClusterHealth(): Promise<boolean> {
    try {
      const res = await fetch(env.SOLANA_RPC_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getHealth' }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }
}

export const solanaService = new SolanaService();
