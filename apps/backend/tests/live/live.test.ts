/**
 * Live API tests — hit real endpoints. Run with `pnpm test:live`.
 * Jupiter (keyless) and Solana RPC run without credentials; CoinGecko needs COINGECKO_API_KEY in .env.
 */
import { describe, expect, it } from 'vitest';
import { env } from '../../src/config/env.js';
import { coinGeckoService } from '../../src/services/coingecko/coingecko.service.js';
import { ReceiptService } from '../../src/services/execution/receipt.service.js';
import { JupiterService } from '../../src/services/jupiter/jupiter.service.js';
import { referencePriceService } from '../../src/services/market/reference-price.service.js';
import { riskService } from '../../src/services/risk/risk.service.js';
import { BalanceService } from '../../src/services/solana/balance.service.js';
import { TransactionService } from '../../src/services/solana/transaction.service.js';
import { ORCA_SOL_USDC, SOL, TX_OWNER, TX_SIG, USDC } from '../helpers/mock-fetch.js';

describe('Jupiter Swap API V2 (live)', () => {
  it('returns a schema-valid SOL→USDC quote', async () => {
    const q = await new JupiterService().quote({ inputMint: SOL, outputMint: USDC, amount: '100000000', slippageBps: 50 });
    expect(BigInt(q.outAmount)).toBeGreaterThan(0n);
    expect(BigInt(q.minOutAmount)).toBeLessThanOrEqual(BigInt(q.outAmount));
    expect(q.route.length).toBeGreaterThan(0);
    console.info('[live] jupiter quote', { outAmount: q.outAmount, router: q.router, priceImpactPct: q.priceImpactPct });
  });
});

describe('Solana RPC (live)', () => {
  it('health check', async () => {
    const h = await new TransactionService().health();
    expect(h.health).toBe('ok');
    console.info('[live] rpc', h);
  });

  it('verifies a real mainnet swap receipt', async () => {
    const r = await new ReceiptService().verify({ signature: TX_SIG, owner: TX_OWNER, inputMint: SOL, outputMint: USDC });
    expect(r.status).toBe('success');
    expect(r.outputDelta?.delta).toBe('2708');
  });

  it('reads SOL and token balances', async () => {
    const b = new BalanceService();
    expect(BigInt((await b.solBalance(TX_OWNER)).lamports)).toBeGreaterThanOrEqual(0n);
    expect((await b.tokenBalance(TX_OWNER, USDC)).decimals).toBe(6);
  });
});

describe.skipIf(!env.COINGECKO_API_KEY)('CoinGecko Onchain API (live, needs COINGECKO_API_KEY)', () => {
  it('pool discovery, detail, OHLCV and trades', async () => {
    const pools = await coinGeckoService.tokenPools(SOL);
    expect(pools.value.length).toBeGreaterThan(0);
    const pool = await coinGeckoService.pool(ORCA_SOL_USDC);
    expect(pool.value.baseToken.mint).toBe(SOL);
    const ohlcv = await coinGeckoService.ohlcv(ORCA_SOL_USDC, 'hour', { aggregate: 1, limit: 25, currency: 'token' });
    expect(ohlcv.value.candles.length).toBeGreaterThan(1);
    const trades = await coinGeckoService.trades(ORCA_SOL_USDC);
    expect(trades.value.length).toBeGreaterThan(0);
  });

  it('reference prices for SOL and USDC', async () => {
    const [sol, usdc] = await Promise.all([referencePriceService.forMint(SOL), referencePriceService.forMint(USDC)]);
    expect(sol.status).toBe('ok');
    expect(usdc.status).toBe('ok');
  });

  it('full risk analysis', async () => {
    const r = await riskService.analyze({ inputMint: SOL, outputMint: USDC, amount: '100000000' });
    expect(r.risk.dataQuality).toBe('complete');
    console.info('[live] risk', r.risk.score, r.risk.classification);
  });
});
