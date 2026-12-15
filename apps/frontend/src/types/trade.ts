export type {
  ExecuteResult,
  GuardedOrderSummary,
  GuardedSubmitResult,
  GuardReceipt,
  OrderSummary,
  QuoteSummary,
  Receipt,
  TradeRequest,
} from '@depthguard/shared-types';

export type ExecutionPhase =
  | 'idle'
  | 'quoting'
  | 'awaiting_confirmation'
  | 'building_order'
  | 'awaiting_wallet_signature'
  | 'submitting'
  | 'verifying'
  | 'verified'
  | 'failed';
