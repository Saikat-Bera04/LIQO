/**
 * End-to-end check of guarded mode through the backend's HTTP API, on a
 * local mainnet fork. Nothing here touches mainnet state.
 *
 *  1. Records a real Jupiter /build route for a fresh wallet (SOL → USDC).
 *  2. Starts solana-test-validator with the DepthGuard program and every
 *     account the route uses cloned from mainnet.
 *  3. Starts the backend against that validator, with Jupiter /build served
 *     from the recording (so the route matches the cloned accounts).
 *  4. guarded-order → wallet signs → guarded-submit → receipt; the receipt
 *     must contain DepthGuard's on-chain ExecutionReceipt for the trade.
 *
 * Needs: solana-test-validator, the built program
 * (programs/depthguard/target/deploy/depthguard.so), JUPITER_API_KEY and
 * HELIUS_RPC_URL (mainnet, for cloning) in apps/backend/.env.
 *
 * Run: pnpm --filter @depthguard/backend e2e:guard-fork
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import dotenv from 'dotenv';
import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey, VersionedTransaction } from '@solana/web3.js';

const ROOT = join(import.meta.dirname, '..');
const PROGRAM_SO = join(ROOT, '../../programs/depthguard/target/deploy/depthguard.so');
const PROGRAM_ID = '6gMmVMju3Gom9tpdBrXBFtSSJuzLTtyYTc1WY3uiF1zc';
const SOL = 'So11111111111111111111111111111111111111112';
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const RPC_PORT = 8999;
const LOCAL_RPC = `http://127.0.0.1:${RPC_PORT}`;
const AMOUNT = '10000000'; // 0.01 SOL

/** Present in solana-test-validator genesis: never cloned. */
const GENESIS = new Set([
  '11111111111111111111111111111111',
  'ComputeBudget111111111111111111111111111111',
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
  'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',
  'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL',
  'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr',
  'Memo1UhkJRfHyvLMcVucJwxXeuD728EqVDDwQDxFMNo',
  'AddressLookupTab1e1111111111111111111111111',
  'Sysvar1nstructions1111111111111111111111111',
  'SysvarRent111111111111111111111111111111111',
  'SysvarC1ock11111111111111111111111111111111',
]);

const secrets = dotenv.parse(readFileSync(join(ROOT, '.env')));
const mainnet = new Connection(secrets.HELIUS_RPC_URL || 'https://api.mainnet-beta.solana.com', {
  commitment: 'confirmed',
  fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(30_000) }),
});

function check(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`CHECK FAILED: ${msg}`);
  console.log(`  ✔ ${msg}`);
}

async function recordBuild(taker: string): Promise<any> {
  const q = new URLSearchParams({
    inputMint: SOL,
    outputMint: USDC,
    amount: AMOUNT,
    taker,
    slippageBps: '100',
    maxBytes: '1012', // what GuardService requests
    dexes: 'Whirlpool', // single DEX keeps the account set clonable
  });
  const res = await fetch(`https://api.jup.ag/swap/v2/build?${q}`, {
    headers: secrets.JUPITER_API_KEY ? { 'x-api-key': secrets.JUPITER_API_KEY } : {},
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Jupiter /build ${res.status}`);
  return res.json();
}

async function cloneArgs(build: any): Promise<string[]> {
  const ixs = [...build.computeBudgetInstructions, ...build.setupInstructions, build.swapInstruction, build.cleanupInstruction, ...build.otherInstructions].filter(Boolean);
  const keys = new Set<string>(Object.keys(build.addressesByLookupTableAddress));
  for (const ix of ixs) {
    keys.add(ix.programId);
    for (const a of ix.accounts) keys.add(a.pubkey);
  }
  const list = [...keys].filter((k) => !GENESIS.has(k));
  const args: string[] = [];
  for (let i = 0; i < list.length; i += 100) {
    const batch = list.slice(i, i + 100);
    const infos = await mainnet.getMultipleAccountsInfo(batch.map((k) => new PublicKey(k)));
    infos.forEach((info, j) => {
      if (!info) return; // the wallet's own accounts, created by setup
      const upgradeable = info.executable && info.owner.toBase58() === 'BPFLoaderUpgradeab1e11111111111111111111111';
      args.push(upgradeable ? '--clone-upgradeable-program' : '--clone', batch[j]!);
    });
  }
  return args;
}

function serveBuild(build: unknown): Promise<{ server: Server; url: string }> {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const ok = req.url?.startsWith('/swap/v2/build');
      res.writeHead(ok ? 200 : 404, { 'content-type': 'application/json' });
      res.end(JSON.stringify(ok ? build : { error: 'only /build is stubbed' }));
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as { port: number };
      resolve({ server, url: `http://127.0.0.1:${port}/swap/v2` });
    });
  });
}

async function waitFor<T>(fn: () => Promise<T | undefined>, timeoutMs: number, what: string): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const v = await fn();
      if (v !== undefined) return v;
    } catch {
      /* not ready */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`timed out waiting for ${what}`);
}

async function main() {
  const wallet = Keypair.generate();
  let validator: ChildProcess | undefined;
  let stub: Server | undefined;
  const ledger = mkdtempSync(join(tmpdir(), 'guard-e2e-'));
  try {
    const build = await recordBuild(wallet.publicKey.toBase58());
    console.log(`route: ${build.routePlan.map((r: any) => r.swapInfo.label).join(' → ')}; quoted ${build.outAmount}, minimum ${build.otherAmountThreshold}`);
    const slot = await mainnet.getSlot('confirmed');
    const clones = await cloneArgs(build);
    console.log(`starting fork at slot ${slot}, cloning ${clones.length / 2} accounts…`);
    validator = spawn(
      'solana-test-validator',
      ['--reset', '--quiet', '--ledger', ledger, '--rpc-port', String(RPC_PORT), '--faucet-port', '9911',
        '--url', mainnet.rpcEndpoint, '--warp-slot', String(slot + 1000), '--bpf-program', PROGRAM_ID, PROGRAM_SO, ...clones],
      { stdio: ['ignore', 'ignore', 'inherit'] }
    );
    const local = new Connection(LOCAL_RPC, 'confirmed');
    await waitFor(() => local.getLatestBlockhash().then(() => true), 300_000, 'validator');
    const airdrop = await local.requestAirdrop(wallet.publicKey, 2 * LAMPORTS_PER_SOL);
    await local.confirmTransaction({ signature: airdrop, ...(await local.getLatestBlockhash()) });

    const jup = await serveBuild(build);
    stub = jup.server;
    Object.assign(process.env, {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      HELIUS_RPC_URL: '',
      SOLANA_RPC_URL: LOCAL_RPC,
      JUPITER_API_URL: jup.url,
      JUPITER_API_KEY: '',
      DEPTHGUARD_PROGRAM_ID: PROGRAM_ID,
    });
    const { buildApp } = await import('../src/app.js');
    const app = await buildApp();
    const post = async (url: string, payload: unknown) => {
      const r = await app.inject({ method: 'POST', url, payload: payload as object });
      return { status: r.statusCode, body: r.json() };
    };

    console.log('backend checks:');
    const health = (await app.inject({ method: 'GET', url: '/api/health' })).json();
    check(health.integrations.depthguard.deployed === true, 'health reports the guard program deployed on the RPC cluster');

    const order = await post('/api/trade/guarded-order', { inputMint: SOL, outputMint: USDC, amount: AMOUNT, slippageBps: 100, taker: wallet.publicKey.toBase58() });
    check(order.status === 200, `guarded-order 200 (got ${order.status} ${order.status !== 200 ? JSON.stringify(order.body) : ''})`);
    const o = order.body.order;
    check(o.guard.minimumOutput === build.otherAmountThreshold, `minimum ${o.guard.minimumOutput} = Jupiter threshold`);
    console.log(`    CU limit ${o.guard.computeUnitLimit}, tx ${Buffer.from(o.transaction, 'base64').length} bytes`);

    const tx = VersionedTransaction.deserialize(Buffer.from(o.transaction, 'base64'));
    tx.sign([wallet]); // the wallet's job (Phantom in the app)
    const signed = Buffer.from(tx.serialize()).toString('base64');

    const impostor = VersionedTransaction.deserialize(Buffer.from(o.transaction, 'base64'));
    impostor.message.recentBlockhash = Keypair.generate().publicKey.toBase58(); // any other blockhash
    impostor.sign([wallet]);
    const rejected = await post('/api/trade/guarded-submit', { signedTransaction: Buffer.from(impostor.serialize()).toString('base64'), requestId: o.requestId });
    check(rejected.status === 400 && rejected.body.error?.code === 'TRANSACTION_MISMATCH', 'a modified transaction is refused');

    const sent = await post('/api/trade/guarded-submit', { signedTransaction: signed, requestId: o.requestId });
    check(sent.status === 200, `guarded-submit 200 (got ${sent.status} ${sent.status !== 200 ? JSON.stringify(sent.body) : ''})`);
    const again = await post('/api/trade/guarded-submit', { signedTransaction: signed, requestId: o.requestId });
    check(again.status === 409, 'a second submission is refused');

    const receipt = await waitFor(
      async () => {
        const r = await post('/api/trade/receipt', {
          signature: sent.body.submission.signature,
          owner: wallet.publicKey.toBase58(),
          inputMint: SOL,
          outputMint: USDC,
          requestId: o.requestId,
        });
        return r.body.receipt?.status === 'pending' || r.body.receipt?.status === 'not_found' ? undefined : r.body.receipt;
      },
      60_000,
      'receipt'
    );
    check(receipt.status === 'success', `receipt status success (${receipt.status}; ${receipt.checks.join(' | ')})`);
    check(receipt.guard?.tradeId === o.guard.tradeId, `on-chain ExecutionReceipt for trade ${o.guard.tradeId}`);
    check(BigInt(receipt.guard.receivedAmount) >= BigInt(receipt.guard.minimumOutput), `received ${receipt.guard.receivedAmount} ≥ minimum ${receipt.guard.minimumOutput}`);
    check(receipt.outputDelta?.delta === receipt.guard.receivedAmount, 'wallet USDC delta equals the guard-measured amount');
    await app.close();
    console.log('\nPASS: guarded swap verified end-to-end on a mainnet fork');
  } finally {
    stub?.close();
    validator?.kill('SIGINT');
    rmSync(ledger, { recursive: true, force: true });
  }
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
);
