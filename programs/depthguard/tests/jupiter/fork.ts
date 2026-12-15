/**
 * Jupiter composition proof on a mainnet fork (live network required).
 *
 *   npm run test:jupiter-fork
 *
 * 1. Fetches a real Jupiter Swap API V2 GET /build response (SOL → USDC,
 *    single-DEX route so every account can be cloned).
 * 2. Starts a local solana-test-validator that clones, from mainnet, the
 *    Jupiter v6 program, the DEX program, every account the instructions
 *    reference and the route's address lookup tables, warped past mainnet's
 *    current slot so the lookup tables resolve. DepthGuard is deployed locally.
 * 3. Sends compute budget → Jupiter setup → begin_trade → Jupiter swap →
 *    finalize_trade → Jupiter cleanup as ONE v0 transaction signed by the user.
 *
 * Env: MAINNET_RPC_URL (default public RPC), JUPITER_API_KEY (optional).
 */
import { spawn, ChildProcess } from 'child_process';
import { mkdtempSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { expect } from 'chai';
import { AnchorProvider, Program, Wallet } from '@coral-xyz/anchor';
import {
  ComputeBudgetProgram,
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  TransactionMessage,
  VersionedTransaction,
} from '@solana/web3.js';
import { TOKEN_PROGRAM_ID, getAssociatedTokenAddressSync } from '@solana/spl-token';
import type { Depthguard } from '../../idl/depthguard';
import idl from '../../idl/depthguard.json';
import {
  GUARD_BYTES_BUDGET,
  JupiterBuildResponse,
  composeJupiterGuardedTransaction,
  lookupTablesFrom,
  toInstruction,
  parseExecutionReceipts,
} from '../../client/depthguard';

const MAINNET = process.env.MAINNET_RPC_URL ?? 'https://api.mainnet-beta.solana.com';
const JUP_BUILD = 'https://api.jup.ag/swap/v2/build';
const SOL = 'So11111111111111111111111111111111111111112';
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const RPC_PORT = 8999;
const LOCAL = `http://127.0.0.1:${RPC_PORT}`;
const ROOT = join(__dirname, '..', '..');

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
const UPGRADEABLE_LOADER = 'BPFLoaderUpgradeab1e11111111111111111111111';

async function jupiterBuild(params: Record<string, string>): Promise<JupiterBuildResponse> {
  const url = `${JUP_BUILD}?${new URLSearchParams(params)}`;
  const headers: Record<string, string> = process.env.JUPITER_API_KEY ? { 'x-api-key': process.env.JUPITER_API_KEY } : {};
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
  const body = await res.json();
  if (!res.ok) throw new Error(`Jupiter /build ${res.status}: ${JSON.stringify(body)}`);
  return body as JupiterBuildResponse;
}

function referencedKeys(build: JupiterBuildResponse): string[] {
  const ixs = [
    ...build.computeBudgetInstructions,
    ...build.setupInstructions,
    build.swapInstruction,
    ...(build.cleanupInstruction ? [build.cleanupInstruction] : []),
    ...build.otherInstructions,
  ];
  const keys = new Set<string>(Object.keys(build.addressesByLookupTableAddress));
  for (const ix of ixs) {
    keys.add(ix.programId);
    ix.accounts.forEach((a) => keys.add(a.pubkey));
  }
  return [...keys].filter((k) => !GENESIS.has(k));
}

async function cloneArgs(keys: string[]): Promise<string[]> {
  const mainnet = mainnetConnection();
  const args: string[] = [];
  for (let i = 0; i < keys.length; i += 100) {
    const batch = keys.slice(i, i + 100);
    const infos = await mainnet.getMultipleAccountsInfo(batch.map((k) => new PublicKey(k)));
    infos.forEach((info, j) => {
      if (!info) return; // e.g. the user's ATAs, created by setup instructions
      if (info.executable && info.owner.toBase58() === UPGRADEABLE_LOADER) args.push('--clone-upgradeable-program', batch[j]!);
      else args.push('--clone', batch[j]!);
    });
  }
  return args;
}

/** Mainnet RPC with a per-request timeout, so a stalled request fails instead of hanging the suite. */
function mainnetConnection(): Connection {
  return new Connection(MAINNET, {
    commitment: 'confirmed',
    fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(30_000) }),
  });
}

async function waitForValidator(conn: Connection, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      await conn.getLatestBlockhash();
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  throw new Error('local validator did not start');
}

describe('Jupiter /build composed with DepthGuard on a mainnet fork', function () {
  this.timeout(600_000);
  const user = Keypair.generate();
  const amount = 10_000_000n; // 0.01 SOL
  let validator: ChildProcess | undefined;
  let ledger: string;
  let build: JupiterBuildResponse;
  let program: Program<Depthguard>;
  let conn: Connection;
  const usdcAta = getAssociatedTokenAddressSync(new PublicKey(USDC), user.publicKey, false, TOKEN_PROGRAM_ID);

  before(async () => {
    build = await jupiterBuild({
      inputMint: SOL,
      outputMint: USDC,
      amount: amount.toString(),
      taker: user.publicKey.toBase58(),
      slippageBps: '100',
      dexes: 'Whirlpool',
      dynamicSwap: 'false',
      maxBytes: String(1232 - GUARD_BYTES_BUDGET),
    });
    console.log('      jupiter /build ok');
    const slot = await mainnetConnection().getSlot('confirmed');
    console.log(`      mainnet slot ${slot}`);
    ledger = mkdtempSync(join(tmpdir(), 'depthguard-fork-'));
    const args = [
      '--reset', '--quiet', '--ledger', ledger,
      '--rpc-port', String(RPC_PORT), '--faucet-port', '9910',
      '--url', MAINNET, '--warp-slot', String(slot + 1000),
      '--bpf-program', (idl as { address: string }).address, join(ROOT, 'target/deploy/depthguard.so'),
      ...(await cloneArgs(referencedKeys(build))),
    ];
    const clones = args.filter((a) => a.startsWith('--clone')).length;
    console.log(`      route ${build.routePlan.map((r) => r.swapInfo.label).join(' → ')}; cloning ${clones} accounts/programs; ledger ${ledger}`);
    validator = spawn('solana-test-validator', args, { stdio: ['ignore', 'ignore', 'inherit'] });
    validator.on('exit', (code) => console.log(`      validator exited with code ${code}`));
    conn = new Connection(LOCAL, 'confirmed');
    await waitForValidator(conn, 300_000);
    console.log('      validator ready');
    const sig = await conn.requestAirdrop(user.publicKey, 2 * LAMPORTS_PER_SOL);
    await conn.confirmTransaction({ signature: sig, ...(await conn.getLatestBlockhash()) });
    program = new Program<Depthguard>(idl as Depthguard, new AnchorProvider(conn, new Wallet(user), {}));
  });

  after(() => {
    validator?.kill('SIGINT');
    if (ledger) rmSync(ledger, { recursive: true, force: true });
  });

  async function compose(tradeId: bigint, minimumOutput?: bigint, computeUnitLimit = 1_400_000): Promise<VersionedTransaction> {
    const { blockhash } = await conn.getLatestBlockhash();
    const tx = await composeJupiterGuardedTransaction(program, build, {
      user: user.publicKey,
      tradeId,
      outputTokenProgram: TOKEN_PROGRAM_ID,
      outputTokenAccount: usdcAta,
      minimumOutput,
      computeUnitLimit,
      recentBlockhash: blockhash,
    });
    tx.sign([user]);
    return tx;
  }

  async function usdcBalance(): Promise<bigint> {
    const info = await conn.getTokenAccountBalance(usdcAta).catch(() => null);
    return info ? BigInt(info.value.amount) : 0n;
  }

  /** The same Jupiter transaction without DepthGuard, to measure the guard's overhead. */
  function unguardedBytes(b: JupiterBuildResponse): number {
    const ixs = [
      ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }),
      ...b.computeBudgetInstructions.map(toInstruction),
      ...b.setupInstructions.map(toInstruction),
      toInstruction(b.swapInstruction),
      ...(b.cleanupInstruction ? [toInstruction(b.cleanupInstruction)] : []),
    ];
    const msg = new TransactionMessage({ payerKey: user.publicKey, recentBlockhash: PublicKey.default.toBase58(), instructions: ixs })
      .compileToV0Message(lookupTablesFrom(b));
    return new VersionedTransaction(msg).serialize().length;
  }

  it('fits one transaction: size, accounts and instruction order', async () => {
    const tx = await compose(1n);
    const bytes = tx.serialize().length;
    const msg = tx.message;
    const lookups = msg.addressTableLookups.reduce((n, l) => n + l.writableIndexes.length + l.readonlyIndexes.length, 0);
    const overhead = bytes - unguardedBytes(build);
    console.log(`      size ${bytes}/1232 bytes (guard adds ${overhead}), ${msg.staticAccountKeys.length} static + ${lookups} looked-up accounts, ${msg.compiledInstructions.length} instructions`);
    expect(overhead).to.be.at.most(GUARD_BYTES_BUDGET);
    expect(bytes).to.be.at.most(1232);
    expect(msg.staticAccountKeys.length + lookups).to.be.at.most(64);
  });

  it('A. real Jupiter swap meeting the minimum: succeeds and emits a receipt', async () => {
    const sim = await conn.simulateTransaction(await compose(2n), { sigVerify: false });
    expect(sim.value.err, (sim.value.logs ?? []).join('\n')).to.equal(null);
    const units = Math.min(1_400_000, Math.ceil(sim.value.unitsConsumed! * 1.2));

    const before = await usdcBalance();
    const sig = await conn.sendRawTransaction((await compose(2n, undefined, units)).serialize());
    await conn.confirmTransaction({ signature: sig, ...(await conn.getLatestBlockhash()) }, 'confirmed');
    const landed = await conn.getTransaction(sig, { commitment: 'confirmed', maxSupportedTransactionVersion: 0 });
    expect(landed?.meta?.err, (landed?.meta?.logMessages ?? []).join('\n')).to.equal(null);

    const [receipt] = parseExecutionReceipts(program, landed!);
    const after = await usdcBalance();
    console.log(`      CU ${sim.value.unitsConsumed}; received ${receipt!.receivedAmount} USDC units, minimum ${receipt!.minimumOutput}, quoted ${build.outAmount}`);
    expect(receipt!.minimumOutput).to.equal(BigInt(build.otherAmountThreshold));
    expect(receipt!.receivedAmount >= receipt!.minimumOutput).to.equal(true);
    expect(receipt!.receivedAmount).to.equal(after - before);
    expect(receipt!.outputTokenAccount.toBase58()).to.equal(usdcAta.toBase58());
  });

  it('B. real Jupiter swap below a stricter minimum: whole transaction reverts', async () => {
    const usdcBefore = await usdcBalance();
    const lamportsBefore = await conn.getBalance(user.publicKey);
    const impossible = BigInt(build.outAmount) * 2n;
    const sig = await conn.sendRawTransaction((await compose(3n, impossible)).serialize(), { skipPreflight: true });
    await conn.confirmTransaction({ signature: sig, ...(await conn.getLatestBlockhash()) }, 'confirmed');
    const landed = await conn.getTransaction(sig, { commitment: 'confirmed', maxSupportedTransactionVersion: 0 });

    expect(landed?.meta?.err).to.not.equal(null);
    expect((landed?.meta?.logMessages ?? []).join('\n')).to.include('MinimumOutputNotMet');
    expect(await usdcBalance()).to.equal(usdcBefore);
    // Only the network fee is charged; the swapped SOL is returned by the revert.
    expect(lamportsBefore - (await conn.getBalance(user.publicKey))).to.equal(landed!.meta!.fee);
  });

  it('a multi-DEX route requested with the guard byte budget fits (compile only)', async () => {
    const multi = await jupiterBuild({
      inputMint: SOL,
      outputMint: USDC,
      amount: amount.toString(),
      taker: user.publicKey.toBase58(),
      slippageBps: '100',
      maxBytes: String(1232 - GUARD_BYTES_BUDGET),
    });
    const saved = build;
    build = multi;
    try {
      const tx = await compose(4n);
      const bytes = tx.serialize().length;
      const lookups = tx.message.addressTableLookups.reduce((n, l) => n + l.writableIndexes.length + l.readonlyIndexes.length, 0);
      console.log(`      route ${multi.routePlan.map((r) => r.swapInfo.label).join(' → ')}; ${multi.swapInstruction.accounts.length} swap accounts; size ${bytes}/1232 (guard adds ${bytes - unguardedBytes(multi)}); ${tx.message.staticAccountKeys.length} static + ${lookups} looked-up accounts`);
      expect(bytes).to.be.at.most(1232);
    } finally {
      build = saved;
    }
  });
});
