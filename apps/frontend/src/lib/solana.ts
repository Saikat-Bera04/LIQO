import { Connection, LAMPORTS_PER_SOL, PublicKey } from '@solana/web3.js';
import { SOLANA_EXPLORER_URL, SOLANA_RPC_URL } from './constants';

export interface PhantomProvider {
  isPhantom?: boolean;
  publicKey?: { toBase58(): string };
  isConnected?: boolean;
  connect: (opts?: { onlyIfTrusted?: boolean }) => Promise<{ publicKey: { toBase58(): string } }>;
  disconnect: () => Promise<void>;
  signTransaction?: <T>(tx: T) => Promise<T>;
  on?: (event: string, cb: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, cb: (...args: unknown[]) => void) => void;
}

export function getPhantomProvider(): PhantomProvider | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    phantom?: { solana?: PhantomProvider };
    solana?: PhantomProvider;
  };
  const provider = w.phantom?.solana ?? w.solana;
  return provider?.isPhantom ? provider : null;
}

export function getSolanaConnection(): Connection {
  return new Connection(SOLANA_RPC_URL, 'confirmed');
}

export async function fetchSolBalance(address: string): Promise<number> {
  const connection = getSolanaConnection();
  const lamports = await connection.getBalance(new PublicKey(address));
  return lamports / LAMPORTS_PER_SOL;
}

export async function fetchSplTokenBalance(
  ownerAddress: string,
  mintAddress: string
): Promise<string> {
  const connection = getSolanaConnection();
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

export function getExplorerTxUrl(signature: string): string {
  return `${SOLANA_EXPLORER_URL}/tx/${encodeURIComponent(signature)}`;
}
