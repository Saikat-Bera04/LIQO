import { Connection, LAMPORTS_PER_SOL, PublicKey } from '@solana/web3.js';
import { SOLANA_EXPLORER_URL } from './constants';
import { NETWORKS, type Cluster } from './networks';

export async function fetchSolBalance(connection: Connection, address: string): Promise<number> {
  const lamports = await connection.getBalance(new PublicKey(address));
  return lamports / LAMPORTS_PER_SOL;
}

export async function fetchSplTokenBalance(
  connection: Connection,
  ownerAddress: string,
  mintAddress: string
): Promise<string> {
  const accounts = await connection.getParsedTokenAccountsByOwner(
    new PublicKey(ownerAddress),
    { mint: new PublicKey(mintAddress) }
  );
  let total = 0n;
  for (const item of accounts.value) {
    const parsed = item.account.data.parsed as {
      info?: { tokenAmount?: { amount?: string } };
    };
    const amt = parsed.info?.tokenAmount?.amount;
    if (amt && /^\d+$/.test(amt)) {
      total += BigInt(amt);
    }
  }
  return total.toString();
}

export function getExplorerTxUrl(signature: string, cluster: Cluster = 'mainnet'): string {
  return `${SOLANA_EXPLORER_URL}/tx/${encodeURIComponent(signature)}${NETWORKS[cluster].explorerSuffix}`;
}
