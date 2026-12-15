import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Keypair, PublicKey, VersionedTransaction } from '@solana/web3.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ReceiptService } from '../../src/services/execution/receipt.service.js';
import {
  BEGIN_TRADE_DISCRIMINATOR,
  EXECUTION_RECEIPT_DISCRIMINATOR,
  FINALIZE_TRADE_DISCRIMINATOR,
  TOKEN_PROGRAM_ID,
  composeGuardedTransaction,
  jupiterSwapParts,
} from '../../src/services/guard/guard.instructions.js';
import { DEVNET_USDC_MINT, JupiterRouteSource, OrcaDevnetRouteSource, fromKitInstruction } from '../../src/services/guard/route-sources.js';
import { SolanaClient } from '../../src/services/solana/solana.client.js';
import { guardReceipts } from '../../src/services/guard/guard.receipt.js';
import { GuardService } from '../../src/services/guard/guard.service.js';
import { jupiterBuildSchema } from '../../src/services/jupiter/jupiter.client.js';
import { parsedTransactionSchema } from '../../src/services/solana/transaction.service.js';
import { fixture, mockFetch, SOL, USDC, type Handler } from '../helpers/mock-fetch.js';

afterEach(() => vi.unstubAllGlobals());

const PROGRAM_ID = '6gMmVMju3Gom9tpdBrXBFtSSJuzLTtyYTc1WY3uiF1zc';
const IDL = JSON.parse(readFileSync(join(import.meta.dirname, '../../../../programs/depthguard/idl/depthguard.json'), 'utf8'));
const build = jupiterBuildSchema.parse(fixture('jupiter/build-sol-usdc.json'));
/** Real devnet transaction from the program's test suite: begin_trade + mock swap + finalize_trade. */
const devnetTx = fixture('rpc/guarded-tx-devnet.json').result;
const DEVNET_USER = 'FD72bTkqdqNAzD7T1U56hDiLZs6TcE57i8fcLkE4oJUY';

const rpcResult = (result: unknown) => ({ body: { jsonrpc: '2.0', id: 1, result } });
const rpcError = (code: number, message: string) => ({ body: { jsonrpc: '2.0', id: 1, error: { code, message } } });

describe('DepthGuard instruction encoding', () => {
  it('matches the IDL discriminators and Anchor hashes', () => {
    const disc = (name: string) => IDL.instructions.find((i: { name: string }) => i.name === name).discriminator;
    expect([...BEGIN_TRADE_DISCRIMINATOR]).toEqual(disc('begin_trade'));
    expect([...FINALIZE_TRADE_DISCRIMINATOR]).toEqual(disc('finalize_trade'));
    expect([...EXECUTION_RECEIPT_DISCRIMINATOR]).toEqual(IDL.events[0].discriminator);
    expect(BEGIN_TRADE_DISCRIMINATOR).toEqual(createHash('sha256').update('global:begin_trade').digest().subarray(0, 8));
    expect(IDL.address).toBe(PROGRAM_ID);
  });

  it('wraps the recorded Jupiter /build route as setup → begin → swap → finalize → cleanup within 1232 bytes', () => {
    const user = new PublicKey(build.setupInstructions[0]!.accounts[0]!.pubkey);
    const mint = new PublicKey(USDC);
    const tx = composeGuardedTransaction(
      jupiterSwapParts(build),
      { programId: new PublicKey(PROGRAM_ID), user, outputMint: mint, outputTokenAccount: user, tokenProgram: TOKEN_PROGRAM_ID, tradeId: 7n },
      { minimumOutput: 557_105n, computeUnitLimit: 300_000, recentBlockhash: '11111111111111111111111111111111' }
    );
    expect(tx.serialize().length).toBeLessThanOrEqual(1232);
    const keys = tx.message.staticAccountKeys.map((k) => k.toBase58());
    const programs = tx.message.compiledInstructions.map((ix) => keys[ix.programIdIndex]);
    const begin = programs.indexOf(PROGRAM_ID);
    const finalize = programs.lastIndexOf(PROGRAM_ID);
    expect(programs.slice(begin + 1, finalize)).toEqual([build.swapInstruction.programId]);
    expect(begin).toBe(1 + build.computeBudgetInstructions.length + build.setupInstructions.length);
    expect(programs.slice(finalize + 1)).toEqual([build.cleanupInstruction!.programId]);
    const beginData = Buffer.from(tx.message.compiledInstructions[begin]!.data);
    expect(beginData.readBigUInt64LE(8)).toBe(7n);
    expect(beginData.readBigUInt64LE(16)).toBe(557_105n);
  });
});

describe('guardReceipts', () => {
  const tx = parsedTransactionSchema.parse(devnetTx);

  it('decodes the ExecutionReceipt event from a real devnet transaction', () => {
    const [r, ...rest] = guardReceipts(tx, PROGRAM_ID);
    expect(rest).toHaveLength(0);
    expect(r).toMatchObject({ programId: PROGRAM_ID, user: DEVNET_USER });
    expect(BigInt(r!.receivedAmount)).toBe(BigInt(r!.finalBalance) - BigInt(r!.initialBalance));
    expect(BigInt(r!.receivedAmount)).toBeGreaterThanOrEqual(BigInt(r!.minimumOutput));
  });

  it('ignores other programs and failed transactions', () => {
    expect(guardReceipts(tx, SOL)).toEqual([]);
    expect(guardReceipts({ ...tx, meta: { ...tx.meta!, err: { InstructionError: [3, { Custom: 6001 }] } } }, PROGRAM_ID)).toEqual([]);
  });
});

describe('ReceiptService with a guarded order', () => {
  const statusOk: Handler = (_u, _i, m) =>
    m === 'getSignatureStatuses'
      ? rpcResult({ context: { slot: 1 }, value: [{ slot: devnetTx.slot, err: null, confirmationStatus: 'confirmed' }] })
      : m === 'getTransaction'
        ? rpcResult(devnetTx)
        : undefined;
  const outputMint = guardReceipts(parsedTransactionSchema.parse(devnetTx), PROGRAM_ID)[0]!.outputMint;
  const req = { signature: devnetTx.transaction.signatures[0], owner: DEVNET_USER, inputMint: SOL, outputMint };

  it('succeeds only with the receipt for the expected trade id', async () => {
    mockFetch(statusOk);
    const svc = new ReceiptService(undefined, PROGRAM_ID);
    const ok = await svc.verify({ ...req });
    expect(ok.status).toBe('success');
    expect(ok.guard?.user).toBe(DEVNET_USER);
    const wrong = await svc.verify({ ...req, guardTradeId: '1' });
    expect(wrong.status).toBe('failed');
    expect(wrong.checks.join(' ')).toMatch(/not a protected execution/);
    const right = await svc.verify({ ...req, guardTradeId: ok.guard!.tradeId });
    expect(right.status).toBe('success');
  });
});

describe('GuardService', () => {
  const taker = Keypair.generate();
  const orderReq = { inputMint: SOL, outputMint: USDC, amount: build.inAmount, slippageBps: 100, taker: taker.publicKey.toBase58() };
  const blockhash = { context: { slot: 1 }, value: { blockhash: '9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin', lastValidBlockHeight: 100 } };

  function upstream(o: { deployed?: boolean; simErr?: unknown; send?: () => ReturnType<Handler> } = {}): Handler {
    return (u, init, m) => {
      if (u.pathname.endsWith('/build')) return { body: fixture('jupiter/build-sol-usdc.json') };
      if (m === 'getAccountInfo') {
        const addr = JSON.parse(String(init!.body)).params[0];
        if (addr === PROGRAM_ID) return rpcResult({ context: { slot: 1 }, value: o.deployed === false ? null : { owner: 'BPFLoaderUpgradeab1e11111111111111111111111', executable: true, lamports: 1, data: ['', 'base64'] } });
        return rpcResult({ context: { slot: 1 }, value: { owner: TOKEN_PROGRAM_ID.toBase58(), executable: false, lamports: 1, data: ['', 'base64'] } });
      }
      if (m === 'getLatestBlockhash') return rpcResult(blockhash);
      if (m === 'simulateTransaction') return rpcResult({ context: { slot: 1 }, value: { err: o.simErr ?? null, logs: ['log'], unitsConsumed: 100_000 } });
      if (m === 'sendTransaction') return o.send ? o.send() : rpcResult('sig111');
      return undefined;
    };
  }

  const newService = () => new GuardService('mainnet', new JupiterRouteSource(), new SolanaClient(), PROGRAM_ID);

  const sign = (b64: string, signer = taker) => {
    const tx = VersionedTransaction.deserialize(Buffer.from(b64, 'base64'));
    tx.sign([signer]);
    return Buffer.from(tx.serialize()).toString('base64');
  };

  it('refuses guarded orders when the program is not deployed on the RPC cluster', async () => {
    mockFetch(upstream({ deployed: false }));
    const svc = newService();
    expect((await svc.status()).deployed).toBe(false);
    await expect(svc.createOrder(orderReq)).rejects.toMatchObject({ statusCode: 503, code: 'GUARD_UNAVAILABLE' });
  });

  it('issues an unsigned guarded transaction with the simulated CU limit and Jupiter minimum', async () => {
    const { calls } = mockFetch(upstream());
    const order = await newService().createOrder(orderReq);
    expect(order.requestId).toBe(`dg-${order.guard.tradeId}`);
    expect(order.guard.minimumOutput).toBe(build.otherAmountThreshold);
    expect(order.guard.computeUnitLimit).toBe(120_000);
    const buildCall = calls.find((c) => c.url.includes('/build'))!;
    expect(new URL(buildCall.url).searchParams.get('maxBytes')).toBe('1012');
    const tx = VersionedTransaction.deserialize(Buffer.from(order.transaction, 'base64'));
    expect(tx.message.staticAccountKeys[0]!.toBase58()).toBe(taker.publicKey.toBase58());
    expect(tx.signatures[0]!.every((b) => b === 0)).toBe(true);
  });

  it('reports a failing simulation instead of issuing the transaction', async () => {
    mockFetch(upstream({ simErr: { InstructionError: [5, { Custom: 6001 }] } }));
    await expect(newService().createOrder(orderReq)).rejects.toMatchObject({
      statusCode: 422,
      code: 'GUARD_SIMULATION_FAILED',
    });
  });

  it('sends only the exact issued message, signed, and only once', async () => {
    const { calls } = mockFetch(upstream());
    const svc = newService();
    const order = await svc.createOrder(orderReq);
    await expect(svc.submit(order.transaction, order.requestId)).rejects.toMatchObject({ statusCode: 400, code: 'VALIDATION_ERROR' });

    const other = await svc.createOrder(orderReq); // different trade id → different message
    await expect(svc.submit(sign(other.transaction), order.requestId)).rejects.toMatchObject({ code: 'TRANSACTION_MISMATCH' });

    const res = await svc.submit(sign(order.transaction), order.requestId);
    expect(res).toMatchObject({ requestId: order.requestId, signature: 'sig111' });
    await expect(svc.submit(sign(order.transaction), order.requestId)).rejects.toMatchObject({ statusCode: 409, code: 'DUPLICATE_SUBMISSION' });
    expect(calls.filter((c) => c.rpcMethod === 'sendTransaction')).toHaveLength(1);
  });

  it('allows a retry after a preflight rejection, blocks after an ambiguous failure', async () => {
    let mode: 'preflight' | 'down' = 'preflight';
    mockFetch(upstream({ send: () => (mode === 'preflight' ? rpcError(-32002, 'Transaction simulation failed') : { status: 503, body: {} }) }));
    const svc = newService();
    const order = await svc.createOrder(orderReq);
    const signed = sign(order.transaction);
    await expect(svc.submit(signed, order.requestId)).rejects.toMatchObject({ statusCode: 422, code: 'GUARD_PREFLIGHT_FAILED' });
    mode = 'down';
    await expect(svc.submit(signed, order.requestId)).rejects.toBeDefined();
    await expect(svc.submit(signed, order.requestId)).rejects.toMatchObject({ code: 'SUBMISSION_OUTCOME_UNKNOWN' });
  });
});

describe('Orca devnet route source', () => {
  it('converts kit instruction roles to web3.js signer/writable flags', () => {
    const ix = fromKitInstruction({
      programAddress: PROGRAM_ID as never,
      accounts: [0, 1, 2, 3].map((role, i) => ({ address: [SOL, USDC, DEVNET_USDC_MINT, PROGRAM_ID][i] as never, role })),
      data: new Uint8Array([1, 2]),
    });
    expect(ix.keys.map((k) => [k.isSigner, k.isWritable])).toEqual([
      [false, false],
      [false, true],
      [true, false],
      [true, true],
    ]);
    expect([...ix.data]).toEqual([1, 2]);
  });

  it('refuses pairs other than SOL/devUSDC without calling the network', async () => {
    const { calls } = mockFetch();
    await expect(
      new OrcaDevnetRouteSource().route({ inputMint: SOL, outputMint: USDC, amount: '1000', taker: PROGRAM_ID })
    ).rejects.toMatchObject({ statusCode: 422, code: 'UNSUPPORTED_PAIR' });
    expect(calls).toHaveLength(0);
  });
});

describe('checkSignedAgainstIssued (wallet edits while signing)', async () => {
  const { checkSignedAgainstIssued } = await import('../../src/services/guard/guard.verify.js');
  const { ComputeBudgetProgram, TransactionInstruction, TransactionMessage } = await import('@solana/web3.js');
  const programId = new PublicKey(PROGRAM_ID);
  const parts = jupiterSwapParts(build);
  const user = new PublicKey(build.setupInstructions[0]!.accounts[0]!.pubkey);
  const blockhash = '11111111111111111111111111111111';
  const issued = composeGuardedTransaction(
    parts,
    { programId, user, outputMint: new PublicKey(USDC), outputTokenAccount: user, tokenProgram: TOKEN_PROGRAM_ID, tradeId: 7n },
    { minimumOutput: 557_105n, computeUnitLimit: 300_000, recentBlockhash: blockhash }
  ).message;
  const issuedIxs = TransactionMessage.decompile(issued, { addressLookupTableAccounts: parts.lookupTables }).instructions;
  const memo = new TransactionInstruction({ programId: new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr'), keys: [], data: Buffer.from('wallet') });
  const recompile = (ixs: InstanceType<typeof TransactionInstruction>[], hash = blockhash) =>
    new TransactionMessage({ payerKey: user, recentBlockhash: hash, instructions: ixs }).compileToV0Message(parts.lookupTables);
  const check = (m: Parameters<typeof checkSignedAgainstIssued>[0]) => checkSignedAgainstIssued(m, issued, parts.lookupTables, programId);
  const beginAt = issuedIxs.findIndex((ix) => ix.programId.equals(programId));

  it('accepts the issued message, and wallet additions outside the guarded swap', () => {
    expect(check(issued)).toEqual({ ok: true, walletAddedPrograms: [] });
    const withWalletEdits = recompile([
      ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 5_000 }),
      ...issuedIxs.filter((ix) => !ix.programId.equals(ComputeBudgetProgram.programId)),
      memo,
    ]);
    expect(check(withWalletEdits)).toEqual({ ok: true, walletAddedPrograms: [memo.programId.toBase58()] });
  });

  it('refuses an instruction inserted inside the guarded swap', () => {
    const ixs = [...issuedIxs];
    ixs.splice(beginAt + 1, 0, memo);
    expect(check(recompile(ixs))).toMatchObject({ ok: false, reason: expect.stringMatching(/inside the guarded swap/) });
  });

  it('refuses a changed minimum, a dropped instruction, or another blockhash', () => {
    const lowered = [...issuedIxs];
    const data = Buffer.from(lowered[beginAt]!.data);
    data.writeBigUInt64LE(1n, 16);
    lowered[beginAt] = new TransactionInstruction({ ...lowered[beginAt]!, data });
    expect(check(recompile(lowered))).toMatchObject({ ok: false, reason: 'a DepthGuard instruction was added or modified' });
    expect(check(recompile(issuedIxs.filter((_, i) => i !== beginAt + 1)))).toMatchObject({ ok: false });
    expect(check(recompile(issuedIxs, PROGRAM_ID))).toEqual({ ok: false, reason: 'blockhash changed' });
  });
});
