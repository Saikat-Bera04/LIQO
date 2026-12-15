import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import {
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionError,
  TransactionInstruction,
} from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID,
  createAccount,
  createMint,
  createTransferCheckedInstruction,
  getAccount,
  mintTo,
} from '@solana/spl-token';
import { randomBytes } from 'crypto';
import { expect } from 'chai';
import type { Depthguard } from '../../idl/depthguard';
import { GuardAccounts, beginTradeIx, finalizeTradeIx, parseExecutionReceipts, ExecutionReceipt } from '../../client/depthguard';

export const provider = anchor.AnchorProvider.env();
anchor.setProvider(provider);
export const program = anchor.workspace.Depthguard as Program<Depthguard>;
export const connection = provider.connection;
const payer = (provider.wallet as anchor.Wallet).payer;

export const DECIMALS = 6;
export const U64_MAX = 2n ** 64n - 1n;

export function randomTradeId(): bigint {
  return BigInt('0x' + randomBytes(8).toString('hex'));
}

/**
 * A user and a "pool" keypair holding an input and an output token. The mock
 * swap is two SPL transfers: input user→pool (user signs), output pool→user
 * (pool signs). It stands in for any external DEX instruction.
 */
export interface Market {
  user: Keypair;
  pool: Keypair;
  tokenProgram: PublicKey;
  inputMint: PublicKey;
  outputMint: PublicKey;
  userIn: PublicKey;
  userOut: PublicKey;
  poolIn: PublicKey;
  poolOut: PublicKey;
}

// FUND_SOL lets the suite run on devnet, where the payer cannot hand out 2 SOL per test user.
export async function fund(to: PublicKey, sol = Number(process.env.FUND_SOL ?? 2)): Promise<void> {
  await provider.sendAndConfirm(
    new Transaction().add(
      SystemProgram.transfer({ fromPubkey: payer.publicKey, toPubkey: to, lamports: Math.round(sol * LAMPORTS_PER_SOL) }),
    ),
  );
}

export async function setupMarket(tokenProgram: PublicKey = TOKEN_PROGRAM_ID, userOutStart = 1_000n): Promise<Market> {
  const user = Keypair.generate();
  const pool = Keypair.generate();
  await fund(user.publicKey);
  const opts = { commitment: 'confirmed' as const };
  const inputMint = await createMint(connection, payer, payer.publicKey, null, DECIMALS, undefined, opts, tokenProgram);
  const outputMint = await createMint(connection, payer, payer.publicKey, null, DECIMALS, undefined, opts, tokenProgram);
  const userIn = await createAccount(connection, payer, inputMint, user.publicKey, undefined, opts, tokenProgram);
  const userOut = await createAccount(connection, payer, outputMint, user.publicKey, undefined, opts, tokenProgram);
  const poolIn = await createAccount(connection, payer, inputMint, pool.publicKey, undefined, opts, tokenProgram);
  const poolOut = await createAccount(connection, payer, outputMint, pool.publicKey, undefined, opts, tokenProgram);
  await mintTo(connection, payer, inputMint, userIn, payer, 1_000_000n, [], opts, tokenProgram);
  await mintTo(connection, payer, outputMint, poolOut, payer, 1_000_000_000n, [], opts, tokenProgram);
  if (userOutStart > 0n) await mintTo(connection, payer, outputMint, userOut, payer, userOutStart, [], opts, tokenProgram);
  return { user, pool, tokenProgram, inputMint, outputMint, userIn, userOut, poolIn, poolOut };
}

export function mockSwap(m: Market, amountIn: bigint, amountOut: bigint): TransactionInstruction[] {
  return [
    createTransferCheckedInstruction(m.userIn, m.inputMint, m.poolIn, m.user.publicKey, amountIn, DECIMALS, [], m.tokenProgram),
    createTransferCheckedInstruction(m.poolOut, m.outputMint, m.userOut, m.pool.publicKey, amountOut, DECIMALS, [], m.tokenProgram),
  ];
}

export function guardAccounts(m: Market, overrides: Partial<GuardAccounts> = {}): GuardAccounts {
  return {
    user: m.user.publicKey,
    outputMint: m.outputMint,
    outputTokenAccount: m.userOut,
    tokenProgram: m.tokenProgram,
    ...overrides,
  };
}

export async function guardIxs(m: Market, tradeId: bigint, minimumOutput: bigint, overrides: Partial<GuardAccounts> = {}) {
  const accounts = guardAccounts(m, overrides);
  return {
    begin: await beginTradeIx(program, accounts, tradeId, minimumOutput),
    finalize: await finalizeTradeIx(program, accounts, tradeId),
  };
}

export interface Landed {
  signature: string;
  err: TransactionError | null;
  logs: string[];
}

/**
 * Sends with preflight skipped so failing transactions are actually processed
 * by the validator (proving on-chain revert, not just simulation rejection).
 * The provider wallet pays the fee, so the user's SOL changes only by what the
 * program does.
 */
export async function sendRaw(ixs: TransactionInstruction[], signers: Keypair[]): Promise<Landed> {
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
  const tx = new Transaction({ feePayer: payer.publicKey, blockhash, lastValidBlockHeight }).add(...ixs);
  tx.sign(payer, ...signers);
  const signature = await connection.sendRawTransaction(tx.serialize(), { skipPreflight: true });
  let confirmError: unknown = null;
  try {
    await connection.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, 'confirmed');
  } catch (e) {
    // On public clusters web3.js can throw the landed transaction's error instead of returning it.
    // The ledger record below decides; if there is none, the original error is rethrown.
    confirmError = e;
  }
  let landed = null;
  for (let i = 0; i < 10 && !landed; i++) {
    landed = await connection.getTransaction(signature, { commitment: 'confirmed', maxSupportedTransactionVersion: 0 });
    if (!landed) await new Promise((r) => setTimeout(r, 1_000));
  }
  if (!landed) throw confirmError ?? new Error(`transaction ${signature} not found after confirmation`);
  return { signature, err: landed.meta?.err ?? null, logs: landed.meta?.logMessages ?? [] };
}

export async function expectSuccess(ixs: TransactionInstruction[], signers: Keypair[]): Promise<ExecutionReceipt[]> {
  const r = await sendRaw(ixs, signers);
  expect(r.err, r.logs.join('\n')).to.equal(null);
  const tx = await connection.getTransaction(r.signature, { commitment: 'confirmed', maxSupportedTransactionVersion: 0 });
  return parseExecutionReceipts(program, tx!);
}

/** Asserts the transaction landed, failed, and its logs name `expected`. */
export async function expectFailure(ixs: TransactionInstruction[], signers: Keypair[], expected: string | RegExp): Promise<Landed> {
  const r = await sendRaw(ixs, signers);
  expect(r.err, 'transaction unexpectedly succeeded').to.not.equal(null);
  const text = r.logs.join('\n');
  if (typeof expected === 'string') expect(text).to.include(expected);
  else expect(text).to.match(expected);
  return r;
}

export async function tokenBalance(account: PublicKey, tokenProgram: PublicKey = TOKEN_PROGRAM_ID): Promise<bigint> {
  return (await getAccount(connection, account, 'confirmed', tokenProgram)).amount;
}
