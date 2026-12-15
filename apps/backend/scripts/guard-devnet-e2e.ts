/**
 * Real guarded swaps on devnet through the backend's HTTP API:
 * SOL → devUSDC, then devUSDC → SOL, on Orca's devnet Whirlpool, each
 * wrapped in DepthGuard begin_trade / finalize_trade.
 *
 * Signs with a local devnet keypair (default ~/.config/solana/id.json,
 * override with DEVNET_KEYPAIR) standing in for the wallet. Spends a little
 * devnet SOL; never touches mainnet. Prints only public keys and signatures.
 *
 * Run: pnpm --filter @depthguard/backend e2e:guard-devnet
 */
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { Keypair, VersionedTransaction } from '@solana/web3.js';

const SOL = 'So11111111111111111111111111111111111111112';
const DEV_USDC = 'BRjpCHtyQLNCo8gqRUr8jtdAj5AjPYQaoqbvcZiHok1k';

function check(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`CHECK FAILED: ${msg}`);
  console.log(`  ✔ ${msg}`);
}

async function main() {
  const path = process.env.DEVNET_KEYPAIR ?? join(homedir(), '.config/solana/id.json');
  const wallet = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(path, 'utf8'))));
  process.env.LOG_LEVEL ??= 'silent';
  const { buildApp } = await import('../src/app.js');
  const app = await buildApp();
  const post = async (url: string, payload: object) => {
    const r = await app.inject({ method: 'POST', url, payload });
    return { status: r.statusCode, body: r.json() };
  };

  const health = (await app.inject({ method: 'GET', url: '/api/health' })).json();
  check(health.integrations.depthguard.devnet.deployed === true, 'DepthGuard deployed on devnet');
  console.log(`wallet ${wallet.publicKey.toBase58()}`);

  async function guardedSwap(inputMint: string, outputMint: string, amount: string) {
    console.log(`\n${inputMint === SOL ? 'SOL → devUSDC' : 'devUSDC → SOL'} (${amount} base units)`);
    const quote = await post('/api/trade/quote', { inputMint, outputMint, amount, slippageBps: 100, cluster: 'devnet' });
    check(quote.status === 200, `quote ${quote.status}: est ${quote.body.quote?.outAmount}, min ${quote.body.quote?.minOutAmount}`);

    const order = await post('/api/trade/guarded-order', { inputMint, outputMint, amount, slippageBps: 100, taker: wallet.publicKey.toBase58(), cluster: 'devnet' });
    check(order.status === 200, `guarded-order ${order.status} ${order.status !== 200 ? JSON.stringify(order.body) : ''}`);
    const o = order.body.order;
    console.log(`    trade ${o.guard.tradeId}, minimum ${o.guard.minimumOutput}, CU ${o.guard.computeUnitLimit}`);

    const tx = VersionedTransaction.deserialize(Buffer.from(o.transaction, 'base64'));
    tx.sign([wallet]);
    const sent = await post('/api/trade/guarded-submit', { signedTransaction: Buffer.from(tx.serialize()).toString('base64'), requestId: o.requestId });
    check(sent.status === 200, `guarded-submit ${sent.status} ${sent.status !== 200 ? JSON.stringify(sent.body) : ''}`);
    const signature = sent.body.submission.signature;
    console.log(`    https://explorer.solana.com/tx/${signature}?cluster=devnet`);

    let receipt: any;
    for (let i = 0; i < 30; i++) {
      const r = await post('/api/trade/receipt', { signature, owner: wallet.publicKey.toBase58(), inputMint, outputMint, requestId: o.requestId });
      receipt = r.body.receipt;
      if (receipt && receipt.status !== 'pending' && receipt.status !== 'not_found') break;
      await new Promise((r) => setTimeout(r, 2000));
    }
    check(receipt?.status === 'success', `receipt ${receipt?.status}: ${receipt?.checks?.join(' | ')}`);
    check(receipt.guard?.tradeId === o.guard.tradeId, 'on-chain ExecutionReceipt for this trade');
    check(BigInt(receipt.guard.receivedAmount) >= BigInt(o.guard.minimumOutput), `received ${receipt.guard.receivedAmount} ≥ minimum ${o.guard.minimumOutput}`);
    return BigInt(receipt.guard.receivedAmount);
  }

  const usdc = await guardedSwap(SOL, DEV_USDC, '10000000'); // 0.01 SOL
  await guardedSwap(DEV_USDC, SOL, (usdc / 2n).toString());
  await app.close();
  console.log('\nPASS: real guarded swaps on devnet');
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
);
