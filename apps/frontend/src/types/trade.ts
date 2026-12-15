export type {
  GuardedQuoteRequest,
  GuardedQuoteResponse,
  TradeRecord,
  TradeStatus,
} from '@depthguard/shared-types';
import type { GuardedQuoteResponse, TradeRecord } from '@depthguard/shared-types';

export interface QuoteApiResponse {
  quote: GuardedQuoteResponse;
}

export interface TradeListResponse {
  trades: TradeRecord[];
  note?: string;
}

export type ExecutionPhase =
  | 'idle'
  | 'quoting'
  | 'awaiting_confirmation'
  | 'awaiting_wallet_signature'
  | 'submitting'
  | 'verifying'
  | 'verified'
  | 'failed';
