import { randomUUID } from 'node:crypto';
import type { GuardedQuoteRequest, GuardedQuoteResponse, TradeRecord } from '@depthguard/shared-types';
import { AppError } from '../../utils/errors.js';
import { jupiterService } from '../jupiter/jupiter.service.js';
import { riskService } from '../risk/risk.service.js';

const tradeStore = new Map<string, TradeRecord>();

export class ExecutionService {
  async createGuardedQuote(input: GuardedQuoteRequest): Promise<GuardedQuoteResponse> {
    const jupQuote = await jupiterService.getQuote(
      input.inputMint,
      input.outputMint,
      input.amount,
      input.slippageBps
    );

    const estimatedSizeUsd = Math.max(100, Number(input.amount) / 1_000_000);
    const riskAssessment = riskService.evaluatePairRisk('SOL/USDC', estimatedSizeUsd);

    return {
      quoteId: randomUUID(),
      inputMint: input.inputMint,
      outputMint: input.outputMint,
      inAmount: input.amount,
      outAmount: jupQuote.outAmount,
      estimatedPriceImpactBps: Math.round(jupQuote.priceImpactPct * 10_000),
      riskAssessment,
      expiresAt: new Date(Date.now() + 30_000).toISOString(),
    };
  }

  beginTrade(params: {
    trader: string;
    inputMint: string;
    outputMint: string;
    inAmount: string;
    minOutAmount: string;
  }): TradeRecord {
    const now = new Date().toISOString();
    const record: TradeRecord = {
      id: randomUUID(),
      trader: params.trader,
      inputMint: params.inputMint,
      outputMint: params.outputMint,
      inAmount: params.inAmount,
      minOutAmount: params.minOutAmount,
      status: 'PENDING',
      createdAt: now,
      updatedAt: now,
    };
    tradeStore.set(record.id, record);
    return record;
  }

  finalizeTrade(tradeId: string, actualOutAmount: string, txSignature?: string): TradeRecord {
    const existing = tradeStore.get(tradeId);
    if (!existing) {
      throw new AppError(404, `Trade ${tradeId} not found`, 'TRADE_NOT_FOUND');
    }
    const updated: TradeRecord = {
      ...existing,
      actualOutAmount,
      txSignature,
      status: 'FINALIZED',
      updatedAt: new Date().toISOString(),
    };
    tradeStore.set(tradeId, updated);
    return updated;
  }

  cancelTrade(tradeId: string): TradeRecord {
    const existing = tradeStore.get(tradeId);
    if (!existing) {
      throw new AppError(404, `Trade ${tradeId} not found`, 'TRADE_NOT_FOUND');
    }
    const updated: TradeRecord = {
      ...existing,
      status: 'CANCELLED',
      updatedAt: new Date().toISOString(),
    };
    tradeStore.set(tradeId, updated);
    return updated;
  }

  listTrades(): TradeRecord[] {
    return Array.from(tradeStore.values());
  }
}

export const executionService = new ExecutionService();
