import { afterEach, describe, expect, it, vi } from 'vitest';
import { ReceiptService } from '../../src/services/execution/receipt.service.js';
import { BalanceService } from '../../src/services/solana/balance.service.js';
import { SolanaClient } from '../../src/services/solana/solana.client.js';
import { ownerDelta, ownerSigned, parsedTransactionSchema, TransactionService } from '../../src/services/solana/transaction.service.js';
import { fixture, mockFetch, SOL, TX_OWNER, TX_SIG, USDC } from '../helpers/mock-fetch.js';

afterEach(() => vi.unstubAllGlobals());

const tx = parsedTransactionSchema.parse(fixture('rpc/tx.json').result);
const USDT = 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB';

describe('balance deltas from a real v1 mainnet transaction', () => {
  it('computes the owner SPL delta from pre/post token balances', () => {
    // owner USDC account: 457131830 → 457134538
    expect(ownerDelta(tx, TX_OWNER, USDC)).toMatchObject({ delta: '2708' });
    expect(ownerDelta(tx, TX_OWNER, USDT)).toMatchObject({ delta: '0' });
  });

  it('computes SOL delta net of the network fee the owner paid', () => {
    // lamports 652930840 → 652891846 = −38994 = −fee; wSOL 0 → 0
    expect(ownerDelta(tx, TX_OWNER, SOL)).toMatchObject({ delta: '0' });
  });

  it('checks the owner signed', () => {
    expect(ownerSigned(tx, TX_OWNER)).toBe(true);
    expect(ownerSigned(tx, USDC)).toBe(false);
  });
});

describe('RPC services (recorded fixtures)', () => {
  it('requests v1-capable jsonParsed transactions', async () => {
    const { calls } = mockFetch();
    await new TransactionService().transaction(TX_SIG);
    expect(calls[0]!.rpcMethod).toBe('getTransaction');
  });

  it('reports health with provider and slot, never the RPC URL', async () => {
    mockFetch();
    const h = await new TransactionService(new SolanaClient('https://mainnet.helius-rpc.com/?api-key=secret')).health();
    expect(h).toMatchObject({ provider: 'helius', health: 'ok', slot: 481756841 });
    expect(JSON.stringify(h)).not.toContain('secret');
  });

  it('does not leak the RPC key in errors', async () => {
    mockFetch(() => ({ status: 503, body: {} }));
    const err = await new TransactionService(new SolanaClient('https://mainnet.helius-rpc.com/?api-key=secret')).health().catch((e) => e);
    expect(JSON.stringify({ m: err.message, d: err.details })).not.toContain('secret');
  });

  it('maps JSON-RPC errors', async () => {
    mockFetch(() => ({ body: { jsonrpc: '2.0', id: 1, error: { code: -32015, message: 'Transaction version (1) is not supported' } } }));
    await expect(new TransactionService().transaction(TX_SIG)).rejects.toMatchObject({ code: 'RPC_ERROR', details: { rpcCode: -32015 } });
  });

  it('reads SOL and token balances with ownership checks', async () => {
    mockFetch();
    const b = new BalanceService();
    expect(await b.solBalance(TX_OWNER)).toMatchObject({ lamports: '652891846', decimals: 9 });
    expect(await b.tokenBalance(TX_OWNER, USDC)).toMatchObject({ amount: '457134538', decimals: 6 });
    await expect(b.tokenBalance(SOL, USDC)).rejects.toMatchObject({ code: 'RPC_INCONSISTENT' });
  });
});

describe('ReceiptService', () => {
  const req = { signature: TX_SIG, owner: TX_OWNER, inputMint: SOL, outputMint: USDC };

  it('marks success only after confirmation, owner signature and positive output delta', async () => {
    mockFetch();
    const r = await new ReceiptService().verify({ ...req, quotedOutAmount: '2700' });
    expect(r.status).toBe('success');
    expect(r.confirmationStatus).toBe('finalized');
    expect(r.ownerSigned).toBe(true);
    expect(r.outputDelta?.delta).toBe('2708');
    expect(r.realizedExecutionDeviationPct).toBeCloseTo((8 / 2700) * 100, 6);
  });

  it('flags output below the quoted minimum', async () => {
    mockFetch();
    expect((await new ReceiptService().verify({ ...req, minOutAmount: '5000' })).status).toBe('below_minimum');
  });

  it('fails when the owner did not sign', async () => {
    mockFetch();
    const r = await new ReceiptService().verify({ ...req, owner: 'Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS' });
    expect(r.status).toBe('failed');
    expect(r.ownerSigned).toBe(false);
  });

  it('fails when the output balance did not increase', async () => {
    mockFetch();
    expect((await new ReceiptService().verify({ ...req, outputMint: USDT })).status).toBe('failed');
  });

  it('is not_found / pending / failed by signature status — never success from a signature alone', async () => {
    const status = (value: unknown) => mockFetch((_u, _i, m) => (m === 'getSignatureStatuses' ? { body: { jsonrpc: '2.0', id: 1, result: { value: [value] } } } : undefined));
    status(null);
    expect((await new ReceiptService().verify(req)).status).toBe('not_found');
    status({ slot: 1, err: null, confirmationStatus: 'processed' });
    expect((await new ReceiptService().verify(req)).status).toBe('pending');
    status({ slot: 1, err: { InstructionError: [0, 'Custom'] }, confirmationStatus: 'confirmed' });
    expect((await new ReceiptService().verify(req)).status).toBe('failed');
  });
});
