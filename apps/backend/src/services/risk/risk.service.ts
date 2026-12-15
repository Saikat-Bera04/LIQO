import { liquidityPressure } from '../../algorithms/liquidity-pressure.js';
import { poolConcentration } from '../../algorithms/pool-concentration.js';
import { impliedQuotePrice, quoteDeviation } from '../../algorithms/price-deviation.js';
import { buildPriceImpactReport } from '../../algorithms/price-impact.js';
import { computeRisk, type ComponentInput } from '../../algorithms/risk-engine.js';
import { historicalVolatility } from '../../algorithms/volatility.js';
import { VOLATILITY } from '../../config/constants.js';
import type { QuoteSummary } from '../../types/execution.types.js';
import type { NormalizedPool } from '../../types/pool.types.js';
import { Decimal, fromBaseUnits, round } from '../../utils/decimal.js';
import { AppError } from '../../utils/errors.js';
import { historicalService, type HistoricalService } from '../analytics/historical.service.js';
import { jupiterService, type JupiterService } from '../jupiter/jupiter.service.js';
import { filterEligiblePools, poolService, type PoolService } from '../market/pool.service.js';
import { referencePriceService, type ReferencePrice, type ReferencePriceService } from '../market/reference-price.service.js';

export interface RiskRequest {
  inputMint: string;
  outputMint: string;
  amount: string;
  slippageBps?: number;
}

type Settled<T> = { ok: true; value: T } | { ok: false; error: string };

async function settle<T>(p: Promise<T>): Promise<Settled<T>> {
  try {
    return { ok: true, value: await p };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'unknown error' };
  }
}

function tokenDecimals(mint: string, ref: Settled<ReferencePrice>, pools: NormalizedPool[]): number | null {
  if (ref.ok && ref.value.decimals !== null) return ref.value.decimals;
  for (const p of pools) {
    if (p.baseToken.mint === mint && p.baseToken.decimals !== null) return p.baseToken.decimals;
    if (p.quoteToken.mint === mint && p.quoteToken.decimals !== null) return p.quoteToken.decimals;
  }
  return null;
}

function refReason(ref: Settled<ReferencePrice>): string | null {
  if (!ref.ok) return `reference price fetch failed: ${ref.error}`;
  if (ref.value.status !== 'ok') return `reference price insufficient: ${ref.value.reason}`;
  return null;
}

export class RiskService {
  constructor(
    private readonly refs: ReferencePriceService = referencePriceService,
    private readonly pools: PoolService = poolService,
    private readonly jupiter: JupiterService = jupiterService,
    private readonly historical: HistoricalService = historicalService
  ) {}

  async analyze(req: RiskRequest) {
    if (req.inputMint === req.outputMint) throw new AppError(400, 'inputMint and outputMint must differ', 'VALIDATION_ERROR');

    const [refIn, refOut, pair, quote] = await Promise.all([
      settle(this.refs.forMint(req.inputMint)),
      settle(this.refs.forMint(req.outputMint)),
      settle(this.pools.pairPools(req.inputMint, req.outputMint)),
      settle(this.jupiter.quote(req)),
    ]);

    const pairPools = pair.ok ? pair.value.pools : [];
    const { eligible, excluded } = filterEligiblePools(pairPools);
    const inDecimals = tokenDecimals(req.inputMint, refIn, pairPools);
    const outDecimals = tokenDecimals(req.outputMint, refOut, pairPools);

    // Trade notional from the independent reference price (not Jupiter's own USD estimate).
    let notionalUsd: Decimal | null = null;
    if (refIn.ok && refIn.value.status === 'ok' && inDecimals !== null) {
      notionalUsd = fromBaseUnits(req.amount, inDecimals).mul(refIn.value.priceUsd);
    }

    // L — liquidity pressure over eligible pools of this exact pair
    const observedLiquidity = eligible.reduce((a, p) => a.plus(p.liquidityUsd!), new Decimal(0));
    const lp = notionalUsd
      ? liquidityPressure({
          tradeNotionalUsd: notionalUsd,
          observedLiquidityUsd: eligible.length ? observedLiquidity : null,
          poolsObserved: eligible.length,
          dataTimestamp: pair.ok ? pair.value.fetchedAt : new Date().toISOString(),
        })
      : { missingReason: refReason(refIn) ?? 'input token decimals unknown' };
    const L: ComponentInput =
      'ratio' in lp
        ? { rawValue: lp.ratio, explanation: `Trade is ${lp.percentage}% of $${round(observedLiquidity, 0)} observed liquidity across ${lp.poolsObserved} pool(s). ${lp.note}` }
        : { rawValue: null, explanation: 'Trade notional / observed pair liquidity', missingReason: pair.ok ? lp.missingReason : `pool discovery failed: ${pair.error}` };

    // C — concentration across eligible pair pools
    const conc = poolConcentration(eligible);
    const C: ComponentInput =
      'hhi' in conc
        ? { rawValue: conc.hhi, explanation: `HHI ${conc.hhi} across ${conc.poolsUsed} pool(s); largest pool holds ${round(new Decimal(conc.shares[0]!.share).mul(100), 2)}%.` }
        : { rawValue: null, explanation: 'Herfindahl index of pair liquidity', missingReason: conc.missingReason };

    // V — volatility of the pair exchange rate from the deepest eligible pool
    const deepest = [...eligible].sort((a, b) => new Decimal(b.liquidityUsd!).comparedTo(a.liquidityUsd!))[0];
    let V: ComponentInput = { rawValue: null, explanation: 'Stdev of hourly log returns', missingReason: 'No eligible pair pool for price history' };
    let volatilityDetail: unknown = null;
    if (deepest) {
      const candles = await settle(this.historical.pairCandles(deepest.address, VOLATILITY.timeframe, VOLATILITY.aggregate, VOLATILITY.window + 1));
      if (candles.ok) {
        const hv = historicalVolatility(candles.value.value.candles.map((c) => c.close), VOLATILITY);
        volatilityDetail = { ...hv, poolAddress: deepest.address, frequency: '1 hour', fetchedAt: candles.value.fetchedAt };
        V = hv.sigma !== null
          ? { rawValue: hv.sigma, explanation: `Hourly log-return stdev ${round(new Decimal(hv.sigma).mul(100), 4)}% over ${hv.returnsUsed} returns (pool ${deepest.address}).` }
          : { rawValue: null, explanation: 'Stdev of hourly log returns', missingReason: hv.missingReason! };
      } else {
        V = { rawValue: null, explanation: 'Stdev of hourly log returns', missingReason: `OHLCV fetch failed: ${candles.error}` };
      }
    }

    // D — executable quote vs independent reference
    const deviation = this.deviation(quote, refIn, refOut, inDecimals, outDecimals);
    const D: ComponentInput =
      'deviationPct' in deviation
        ? { rawValue: deviation.deviationPct, explanation: `Quote gives ${deviation.quotePrice} vs reference ${deviation.referencePrice} output per input (${deviation.signedDeviationPct}%).` }
        : { rawValue: null, explanation: '|P_quote − P_ref| / P_ref × 100', missingReason: deviation.missingReason };

    const risk = computeRisk({ liquidityPressure: L, volatility: V, concentration: C, quoteDeviation: D });

    return {
      request: req,
      risk,
      metrics: {
        tradeNotionalUsd: notionalUsd ? notionalUsd.toSignificantDigits(12).toString() : null,
        liquidityPressure: lp,
        concentration: conc,
        volatility: volatilityDetail,
        quoteDeviation: deviation,
        priceImpact: buildPriceImpactReport({
          jupiterPriceImpactPct: quote.ok ? quote.value.priceImpactPct : null,
          quoteToReferenceSignedPct: 'signedDeviationPct' in deviation ? deviation.signedDeviationPct : null,
          tradeNotionalUsd: notionalUsd ? notionalUsd.toNumber() : null,
        }),
      },
      referencePrices: {
        input: refIn.ok ? refIn.value : { status: 'error', reason: refIn.error },
        output: refOut.ok ? refOut.value : { status: 'error', reason: refOut.error },
      },
      pairPools: { eligible, excluded, discoveryError: pair.ok ? null : pair.error },
      quote: quote.ok ? quote.value : { error: quote.error },
      sourceTimestamps: {
        coingeckoPools: pair.ok ? pair.value.fetchedAt : null,
        referenceInput: refIn.ok ? refIn.value.fetchedAt : null,
        referenceOutput: refOut.ok ? refOut.value.fetchedAt : null,
        jupiterQuote: quote.ok ? quote.value.fetchedAt : null,
      },
    };
  }
  private deviation(
    quote: Settled<QuoteSummary>,
    refIn: Settled<ReferencePrice>,
    refOut: Settled<ReferencePrice>,
    inDecimals: number | null,
    outDecimals: number | null
  ): ReturnType<typeof quoteDeviation> {
    if (!quote.ok) return { missingReason: `Jupiter quote failed: ${quote.error}` };
    if (inDecimals === null || outDecimals === null) return { missingReason: 'token decimals unknown' };
    const reason = refReason(refIn) ?? refReason(refOut);
    if (reason || !refIn.ok || !refOut.ok || refIn.value.status !== 'ok' || refOut.value.status !== 'ok') {
      return { missingReason: reason ?? 'reference price unavailable' };
    }
    const qp = impliedQuotePrice(quote.value.inAmount, inDecimals, quote.value.outAmount, outDecimals);
    // Reference in output-per-input units: USD(in) / USD(out)
    return quoteDeviation(qp, new Decimal(refIn.value.priceUsd).div(refOut.value.priceUsd));
  }
}

export const riskService = new RiskService();
